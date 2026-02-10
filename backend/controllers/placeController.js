const Place = require('../models/Place');
// const Hotel = require('../models/Hotel'); // <-- REMOVED outdated model
// const Transportation = require('../models/Transportation'); // <-- REMOVED outdated model
const { syncPlaces, syncHotels, syncTransportation } = require('../ingestion/openTripMapWorker');
const mongoose = require('mongoose'); // <-- Added mongoose import

// --- In-memory Caches & Sync Tracking (Unchanged) ---
const searchCache = new Map();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const failedQueries = new Map();
const FAILURE_CACHE_TTL = 15 * 60 * 1000; // 15 minutes
const syncingQueries = new Set();
const generateCacheKey = (query, options = {}) => `${query}-${JSON.stringify(options)}`;
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of searchCache.entries()) {
    if (now - value.timestamp > CACHE_TTL) searchCache.delete(key);
  }
  for (const [key, timestamp] of failedQueries.entries()) {
    if (now - timestamp > FAILURE_CACHE_TTL) failedQueries.delete(key);
  }
}, 60 * 1000);

/**
 * Search: Uses the optimized search static method on the Place model (Unchanged)
 */
const searchPlaces = async (req, res, next) => {
  let destinationNameForNearby = null;
  let coordsForNearby = null;

  try {
    const { query, lat, lng, page = 1, limit = 20, sortBy = 'searchScore' } = req.query;
    if (!query || query.trim().length < 2) {
      return res.status(400).json({ message: 'Search query must be at least 2 characters long' });
    }
    const searchQuery = query.trim().toLowerCase();
    const parsedPage = parseInt(page);
    const parsedLimit = parseInt(limit);

    // --- Cache Checks (Unchanged) ---
    if (failedQueries.has(searchQuery)) {
      console.log(`[Place Controller] In-memory cache hit (failure) for: "${searchQuery}"`);
      return res.status(404).json({ message: `We couldn't find "${query}". Please check the spelling or try a different location.` });
    }
    const cacheKey = generateCacheKey(searchQuery, { page: parsedPage, limit: parsedLimit, sortBy });
    if (parsedPage === 1) {
       const cachedResult = searchCache.get(cacheKey);
       if (cachedResult) {
         console.log(`[Place Controller] In-memory cache hit for: "${searchQuery}" (page: ${parsedPage}, sort: ${sortBy})`);
         return res.json(cachedResult.data);
       }
    }
    // --- End Cache Checks ---

    const searchOptions = { limit: parsedLimit, skip: (parsedPage - 1) * parsedLimit, sortBy, lat, lng };
    let places = await Place.searchWithOptimization(searchQuery, searchOptions);
    let total = await Place.countDocuments({ $text: { $search: searchQuery }, name: { $ne: null, $ne: "", $ne: "Unnamed Attraction" } });

    // --- Sync-on-Demand Logic (Unchanged) ---
    if (places.length === 0 && parsedPage === 1) {
      if (syncingQueries.has(searchQuery)) {
        console.log(`[Place Controller] Sync already in progress for "${searchQuery}". Preventing duplicate sync.`);
        return res.status(409).json({ message: "A sync for this query is already in progress. Please try again in a moment." });
      }
      console.log(`[Place Controller] No local results for "${searchQuery}", starting sync-on-demand...`);
      syncingQueries.add(searchQuery);
      try {
        const coordinates = lat && lng ? { lat: parseFloat(lat), lon: parseFloat(lng) } : null;
        const syncedResults = await syncPlaces(searchQuery, coordinates);

        if (!syncedResults || syncedResults.length === 0) {
          console.log(`[Sync Process] Sync for "${searchQuery}" yielded no results. Caching failure in memory.`);
          failedQueries.set(searchQuery, Date.now());
          return res.json({ results: [], total: 0, page: 1, limit: parsedLimit, query: searchQuery });
        }

        if (syncedResults.length > 0) {
           destinationNameForNearby = syncedResults[0].destination || searchQuery;
           if (syncedResults[0].location?.coordinates) {
               coordsForNearby = { lat: syncedResults[0].location.coordinates[1], lng: syncedResults[0].location.coordinates[0] };
           } else if (coordinates) { coordsForNearby = { lat: coordinates.lat, lng: coordinates.lon }; }
        }

        console.log(`[Place Controller] Sync complete. Re-querying for "${searchQuery}"...`);
        places = await Place.searchWithOptimization(searchQuery, searchOptions);
        total = await Place.countDocuments({ $text: { $search: searchQuery }, name: { $ne: null, $ne: "", $ne: "Unnamed Attraction" } });

      } catch (err) {
        console.error(`[Sync Process] Sync-on-demand failed critically for "${searchQuery}":`, err);
        failedQueries.set(searchQuery, Date.now());
        return res.status(500).json({ message: "We had trouble discovering this new location. Please try again." });
      } finally {
        syncingQueries.delete(searchQuery);
        console.log(`[Sync Process] Finished for "${searchQuery}". Removing from active syncs.`);
      }
    }
    // --- END Sync-on-Demand Logic ---

    if (!destinationNameForNearby && places.length > 0) {
        destinationNameForNearby = places[0].destination || searchQuery;
        if (places[0].location?.coordinates) {
            coordsForNearby = { lat: places[0].location.coordinates[1], lng: places[0].location.coordinates[0] };
        } else if (lat && lng) { coordsForNearby = { lat: parseFloat(lat), lng: parseFloat(lng) }; }
    }

    const responseData = { results: places, total, page: parsedPage, limit: parsedLimit, query: searchQuery };

    if (places.length > 0 && parsedPage === 1) {
       searchCache.set(cacheKey, { data: responseData, timestamp: Date.now() });
       console.log(`[Place Controller] Cached results for "${searchQuery}" in memory.`);
    }

    res.json(responseData);

    if (parsedPage === 1 && destinationNameForNearby && coordsForNearby) {
      console.log(`[Background Sync] Triggering for Hotels & Transport for "${destinationNameForNearby}"`);
      // No await - fire and forget
      syncHotels(destinationNameForNearby, coordsForNearby.lat, coordsForNearby.lng)
        .catch(err => console.error(`[Background Sync Error - Hotels] for "${destinationNameForNearby}":`, err.message));
      syncTransportation(destinationNameForNearby, coordsForNearby.lat, coordsForNearby.lng)
        .catch(err => console.error(`[Background Sync Error - Transport] for "${destinationNameForNearby}":`, err.message));
    } else if (parsedPage === 1) {
        console.warn(`[Background Sync] Skipping nearby sync - insufficient destination/coordinate info for "${searchQuery}".`);
    }

  } catch (error) {
    console.error(`[Place Controller] Top-level search error for query "${req.query.query}":`, error.message);
    if (!res.headersSent) {
      res.status(500).json({ message: 'Server error during search operation.' });
    }
  }
};

// --- ✨ getPlaceById REMOVED ---
// This logic is now handled directly in placeRoutes.js to correctly
// find by either _id or xid. Keeping it here would be redundant
// and potentially cause conflicts if routes.js wasn't updated.

/**
 * Get Hotels: NOW SEARCHES THE 'PLACE' COLLECTION
 */
const getHotels = async (req, res, next) => {
  try {
    const { destination, lat, lng } = req.query;
    if (!destination) { return res.status(400).json({ message: 'Destination parameter is required' }); }

    // --- ✨ THE FIX ---
    // Query the Place collection with category 'hotel'
    const dbQuery = {
      destination: { $regex: destination, $options: 'i' },
      category: 'hotel', // <-- Search for places categorized as hotels
      name: { $ne: null, $ne: "", $ne: "Unnamed Attraction" }
    };
    // If coordinates are provided, add a $near condition
    if (lat && lng) {
      dbQuery.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: 20000 // 20km radius (adjust as needed)
        }
      };
    }

    // Query the PLACE collection now
    let hotels = await Place.find(dbQuery)
        .limit(15)
        .select('_id xid name address rating reviews imageUrl') // Ensure _id and xid are selected
        .lean();
    // --- End Fix ---

    // Sync logic (optional, can be kept if syncHotels updates the Place collection)
    if (hotels.length === 0 && lat && lng) {
      console.log(`[Place Controller] No hotels found locally in Place collection for "${destination}". Triggering sync.`);
       syncHotels(destination, parseFloat(lat), parseFloat(lng)) // This should update Place collection
         .then(syncedHotels => {
             console.log(`[Place Controller] Hotel sync completed in background for "${destination}". Found: ${syncedHotels.length}`);
             // If syncHotels returns the newly added places, you could potentially re-query here
             // but it adds complexity. Better to rely on background sync for future requests.
         })
         .catch(err => console.error(`[Place Controller] Background hotel sync failed for "${destination}":`, err.message));
      res.json([]); // Return empty array for now
    } else {
        console.log(`[GetHotels] Found ${hotels.length} hotels in Place collection for ${destination}`);
        res.json(hotels); // Return hotels found in DB
    }
  } catch (error) {
    console.error('[Place Controller] Hotels search error:', error.message);
    next(error); // Pass to error handler
  }
};

/**
 * Get Transportation: NOW SEARCHES THE 'PLACE' COLLECTION
 */
const getTransportation = async (req, res, next) => {
    try {
        const { destination, lat, lng } = req.query;
        if (!destination) { return res.status(400).json({ message: 'Destination parameter is required' }); }

        // --- ✨ THE FIX ---
        // Query the Place collection with relevant categories
        const dbQuery = {
            destination: { $regex: destination, $options: 'i' },
            category: { $in: ['transport', 'airport', 'station', 'bus_station', 'railway_station'] }, // Use multiple relevant categories
            name: { $ne: null, $ne: "", $ne: "Unnamed Attraction" }
        };
        // Add geospatial query if coords provided
        if (lat && lng) {
          dbQuery.location = {
            $near: {
              $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
              $maxDistance: 25000 // 25km radius
            }
          };
        }

        // Query the PLACE collection
        let transport = await Place.find(dbQuery)
            .limit(10)
            .select('_id xid name address category tags phone') // Ensure _id and xid selected
            .lean();
        // --- End Fix ---

        // Sync logic (optional)
        if (transport.length === 0 && lat && lng) {
            console.log(`[Place Controller] No transport found locally in Place collection for "${destination}". Triggering sync.`);
            syncTransportation(destination, parseFloat(lat), parseFloat(lng)) // Should update Place collection
              .then(syncedTransport => {
                 console.log(`[Place Controller] Transport sync completed in background for "${destination}". Found: ${syncedTransport.length}`);
              })
              .catch(err => console.error(`[Place Controller] Background transport sync failed for "${destination}":`, err.message));
            res.json([]); // Return empty for now
        } else {
            console.log(`[GetTransport] Found ${transport.length} transport options in Place collection for ${destination}`);
            res.json(transport);
        }
    } catch (error) {
        console.error('[Place Controller] Transportation search error:', error.message);
        next(error); // Pass error
    }
};

// --- OTHER CONTROLLERS (Unchanged, Assumed Correct) ---

const getSearchSuggestions = async (req, res, next) => { // Added next
  try {
    const { query } = req.query;
    if (!query || query.length < 2) { return res.json([]); }
    // Querying Place collection is correct here
    const suggestions = await Place.find({
      $or: [{ name: { $regex: `^${query}`, $options: 'i' } }, { destination: { $regex: `^${query}`, $options: 'i' } }],
      name: { $ne: null, $ne: "", $ne: "Unnamed Attraction" }
    }).select('name destination').limit(10).lean();

    const uniqueNames = new Set();
    suggestions.forEach(s => {
        uniqueNames.add(s.name);
         if(s.destination && !uniqueNames.has(s.destination)) {
             uniqueNames.add(s.destination);
         }
     });

    res.json(Array.from(uniqueNames).slice(0, 10).map(name => ({ name })));

  } catch (error) {
    console.error('[Place Controller] Suggestions error:', error.message);
    next(error); // Pass error
  }
};

const getFeaturedDestinations = async (req, res, next) => { // Added next
  try {
    // Aggregation on Place collection is correct
    const destinations = await Place.aggregate([
      { $match: { rating: { $gte: 4.0 }, reviews: { $gte: 100 }, destination: {$ne: null} } },
      { $group: { _id: '$destination', avgRating: { $avg: '$rating' }, count: { $sum: 1 }, imageUrl: { $first: '$imageUrl' } } },
      { $sort: { count: -1, avgRating: -1 } },
      { $limit: 6 },
      { $project: { destination: '$_id', avgRating: 1, count: 1, imageUrl: 1, _id: 0 } }
    ]);
    res.json(destinations);
  } catch (error) {
    console.error('[Place Controller] Featured destinations error:', error.message);
    next(error); // Pass error
  }
};

const getPlacesByCategory = async (req, res, next) => { // Added next
  try {
    const { category, destination } = req.query;
    if (!category || !destination) { return res.status(400).json({ message: 'Category and destination are required' }); }
    // Querying Place collection is correct
    const places = await Place.find({
      destination: { $regex: destination, $options: 'i' }, // Added destination filter
      $or: [{ category: { $regex: category, $options: 'i' } }, { tags: { $in: [new RegExp(category, 'i')] } }],
      name: { $ne: null, $ne: "", $ne: "Unnamed Attraction" }
    })
      .sort({ searchScore: -1, rating: -1 })
      .limit(10).lean();
    res.json(places);
  } catch (error) {
    console.error('[Place Controller] Category search error:', error.message);
    next(error); // Pass error
  }
};

const getPopularPlaces = async (req, res, next) => { // Added next
  try {
    const limit = parseInt(req.query.limit) || 12;
    // Querying Place collection is correct
    const places = await Place.find({
      rating: { $gte: 4.0 },
      name: { $ne: null, $ne: "", $ne: "Unnamed Attraction" }
    })
      .sort({ popularity: -1, reviews: -1, rating: -1 })
      .limit(limit).lean();
    res.json(places);
  } catch (error) {
    console.error('[Place Controller] Popular places error:', error.message);
    next(error); // Pass error
  }
};

const clearSearchCache = (req, res) => { // Removed next (not needed if no async)
  searchCache.clear();
  failedQueries.clear();
  console.log(`[Place Controller] In-memory caches cleared`);
  res.json({ message: 'In-memory caches cleared successfully' });
};


module.exports = {
  searchPlaces,
  // getPlaceById is handled by placeRoutes.js now
  getHotels,
  getTransportation,
  getSearchSuggestions,
  getFeaturedDestinations,
  getPlacesByCategory,
  getPopularPlaces,
  clearSearchCache,
};