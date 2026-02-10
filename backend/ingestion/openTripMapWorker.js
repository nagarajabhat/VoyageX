// ingestion/openTripMapWorker.js
require('dotenv').config();
const axios = require('axios');
const mongoose = require('mongoose');
const Place = require('../models/Place');
// Removed Hotel and Transportation models

const GEOAPIFY_API_KEY = process.env.GEOAPIFY_KEY;
const GEOAPIFY_API_URL = 'https://api.geoapify.com/v2/places';
const WIKIPEDIA_API_URL = 'https://en.wikipedia.org/api/rest_v1/page/summary';

// Define the threshold for bbox search results
const MINIMUM_RESULTS_THRESHOLD = 15;

// --- Helper Functions ---
const determinePlaceType = (categories, name) => {
    const nameLower = name.toLowerCase();
    // Ensure categories is an array before joining
    const catsLower = Array.isArray(categories) ? categories.join(' ').toLowerCase() : '';
    if (nameLower.includes('temple') || catsLower.includes('religion')) return 'religious';
    if (nameLower.includes('museum')) return 'museum';
    if (nameLower.includes('park') || catsLower.includes('leisure.park') || nameLower.includes('garden')) return 'park';
    if (nameLower.includes('beach')) return 'beach';
    if (nameLower.includes('palace') || catsLower.includes('historic')) return 'historical';
    if (catsLower.includes('natural.water') || nameLower.includes('waterfall') || nameLower.includes('falls') || nameLower.includes('lake')) return 'natural';
    if (nameLower.includes('mall') || catsLower.includes('shopping')) return 'shopping';
    if (nameLower.includes('restaurant') || catsLower.includes('catering')) return 'dining';
    if (nameLower.includes('hotel') || catsLower.includes('accommodation.hotel')) return 'hotel'; // More specific check
    if (nameLower.includes('viewpoint')) return 'landmark';
    return 'landmark'; // Default category
};

const generateEnglishDescription = (name, placeType, destination) => {
    const descriptions = {
      religious: `${name} is a place of worship in ${destination} showcasing local traditions.`,
      museum: `${name} museum in ${destination} features exhibits on art, history, and culture.`,
      historical: `${name} is a landmark in ${destination} preserving heritage and stories.`,
      park: `${name} park in ${destination} offers green spaces and walking trails.`,
      beach: `${name} beach in ${destination} offers sandy shores and clear waters.`,
      natural: `${name} is a natural attraction near ${destination} with scenic beauty.`,
      landmark: `${name} is an iconic landmark in ${destination} known for its significance.`,
      shopping: `${name} is a shopping destination in ${destination} with various stores.`,
      dining: `${name} offers dining experiences in ${destination}, featuring local flavors.`,
      hotel: `${name} offers accommodation in ${destination}.` // Added hotel description
    };
    return descriptions[placeType] || `${name} is a popular attraction in ${destination}.`;
};

const generateEnglishContent = (name, categories, destination) => {
    const placeType = determinePlaceType(categories || [], name); // Ensure categories is an array
    const description = `${name} is a notable ${placeType} in the ${destination} area.`;
    const detailedDescription = generateEnglishDescription(name, placeType, destination);
    return { description, detailedDescription };
};

const fetchWikipediaSummary = async (placeName, destinationName) => {
    // Basic validation
    if (!placeName || !destinationName) return null;
    try {
        const cleanPlaceName = placeName.split(',')[0].trim();
        const destinationPart = destinationName.split(',')[0].trim();
        // Construct search queries
        const searchQueries = [`${cleanPlaceName} ${destinationPart}`, cleanPlaceName];

        for (const query of searchQueries) {
            try {
                // Fetch summary from Wikipedia API
                const response = await axios.get(`${WIKIPEDIA_API_URL}/${encodeURIComponent(query)}`, { timeout: 8000 });
                // Check for valid extract and avoid disambiguation pages
                if (response.data && response.data.extract && response.data.type !== 'disambiguation') {
                    console.log(`✅ Wikipedia data found for: ${query}`);
                    return response.data; // Return the first valid result
                }
            } catch (wikiError) {
                // Log specific wiki error only if it's not a 404 (Not Found)
                if (wikiError.response && wikiError.response.status !== 404) {
                   console.warn(`⚠️ Wikipedia API request error for "${query}": ${wikiError.message}`);
                }
                // Continue to next query even if one fails
            }
        }
        // If no suitable page found after trying queries
        // console.log(`ℹ️ No direct Wikipedia match found for "${placeName}" in "${destinationName}"`);
        return null;
    } catch (error) {
        console.error(`❌ Unexpected error in fetchWikipediaSummary for "${placeName}":`, error.message);
        return null; // Return null on unexpected errors
    }
};

const generateEnglishFacilities = (categories, features) => {
    const facilities = {};
    const facilityMap = {
        'amenity.toilet': 'Restrooms', 'amenity.parking': 'Parking',
        'catering.restaurant': 'Restaurant', 'catering.cafe': 'Cafe',
        'commercial.shopping_mall': 'Shopping', 'entertainment.museum': 'Guided Tours',
        'tourism.information': 'Information Center', 'amenity.bench': 'Seating Areas',
        'leisure.park': 'Walking Trails', 'internet_access': 'Wifi' // Added Wifi mapping
    };
    // Map categories to facility names
    if (Array.isArray(categories)) {
        categories.forEach((cat) => {
            if (facilityMap[cat]) {
                facilities[facilityMap[cat]] = 'Available';
            }
        });
    }
    // Check features object for specific details like internet access
    if (features?.internet_access && features.internet_access !== 'no' && !facilities['Wifi']) {
        facilities['Wifi'] = 'Available';
    }
    // Default assumptions
    facilities['Information'] = 'Available';
    facilities['Photography'] = 'Allowed';
    return facilities;
};

const determineBestTime = (placeType, destination) => {
    if (placeType === 'beach' || placeType === 'natural') return ['Late Morning', 'Afternoon'];
    if (placeType === 'park') return ['Morning', 'Late Afternoon'];
    return ['Morning', 'Weekdays']; // Default suggestion
};
const estimateVisitDuration = (placeType) => {
    const durations = { museum: '2-3 hours', religious: '1-2 hours', park: '2-4 hours', beach: '3-6 hours', natural: '2-5 hours', historical: '1-3 hours' };
    return durations[placeType] || '1-2 hours'; // Default duration
};
const determinePriceRange = (placeType, features) => {
    // Check rawData for fee indication if available
    if (features?.fee === 'yes') {
        if (placeType === 'museum' || placeType === 'historical') return '$$-$$$ (Varies)';
        return '$-$$ (Varies)';
    }
    if (features?.fee === 'no') return 'Free';
    // Fallback based on type if fee info is missing
    if (placeType === 'museum' || placeType === 'historical') return '$ (Likely free or low cost)';
    if (placeType === 'religious' || placeType === 'park' || placeType === 'natural' || placeType === 'beach') return 'Free (Usually)';
    return 'Varies'; // Default if unknown
};
const generateEnglishCulturalContext = (placeType, destination) => {
    const contexts = { religious: `Represents spiritual traditions of ${destination}.`, museum: `Preserves cultural/historical significance of ${destination}.`, historical: `Documents important events in ${destination}'s past.` };
    return contexts[placeType] || ''; // Return empty string if not applicable
};
const generateEnglishVisitorTips = (placeType) => {
    const tips = { religious: ['Dress modestly', 'Respect customs'], museum: ['Allow ample time', 'Check exhibit schedules'], beach: ['Bring sunscreen/water', 'Swim safely'], park: ['Wear comfortable shoes', 'Stay on trails'], natural: ['Check weather', 'Bring water'], historical: ['Consider guided tours', 'Wear comfortable shoes'] };
    return tips[placeType] || ['Check opening hours before visiting']; // Default tip
};
const generateEnglishHistoricalContext = (placeType, name) => {
    // Provide context only if it's explicitly historical
    return placeType === 'historical' ? `Historically significant site related to ${name}.` : '';
};

// Generates the 'details' subdocument for a Place
const generateEnglishPlaceDetails = (place, destination) => {
  const categories = place.tags || []; // Use tags from Geoapify data
  const features = place.rawData || {}; // Raw data might contain fee info, etc.
  const placeType = determinePlaceType(categories, place.name);
  return {
    // internationalNames: { en: place.name }, // This might be redundant if place.name is already English
    facilities: generateEnglishFacilities(categories, features),
    accessibility: ['Check locally for accessibility details'], // Safer default, requires specific data
    bestTimeToVisit: determineBestTime(placeType, destination.name),
    duration: estimateVisitDuration(placeType),
    priceRange: determinePriceRange(placeType, features),
    coordinates: { // Ensure coordinates exist before accessing
      latitude: place.location?.coordinates?.[1] || null,
      longitude: place.location?.coordinates?.[0] || null
    },
    placeType: placeType,
    culturalSignificance: generateEnglishCulturalContext(placeType, destination.name),
    visitorTips: generateEnglishVisitorTips(placeType),
    historicalContext: generateEnglishHistoricalContext(placeType, place.name),
    features: categories.slice(0, 8), // Limit features shown for brevity
  };
};

// Processes an array in batches with error handling and delay
const processInBatches = async (array, processFunction, batchSize) => {
  if (!Array.isArray(array) || array.length === 0) return; // Handle empty or invalid array
  for (let i = 0; i < array.length; i += batchSize) {
    const batch = array.slice(i, i + batchSize);
    // Use Promise.allSettled to continue even if some promises in the batch fail
    const results = await Promise.allSettled(batch.map((item) => processFunction(item)));
    // Optional: Log errors from settled promises that were rejected
    results.forEach((result, index) => {
        if (result.status === 'rejected') {
            console.error(`❌ Error processing batch item ${i + index}: ${result.reason?.message || result.reason}`);
        }
    });
    // Add a small delay between batches to avoid overwhelming APIs or the database
    await new Promise((resolve) => setTimeout(resolve, 300)); // 300ms delay
  }
};

// Fetches place data from Geoapify API based on filter and categories
const fetchGeoapifyData = async (filter, categories, destination) => {
  try {
    // Set up request parameters
    const params = {
        categories,
        limit: 50, // Max results per request
        apiKey: GEOAPIFY_API_KEY,
        lang: 'en', // Request English results
        rankBy: 'popularity' // Prioritize popular results
    };
    // Apply location filter (bounding box or circle radius)
    if (filter.bbox) {
      params.filter = `rect:${filter.bbox.join(',')}`; // Bbox format: minLon,minLat,maxLon,maxLat
    } else if (filter.lat && filter.lon) { // Ensure lat/lon exist for circle filter
      const radius = filter.radius || 20000; // Default radius 20km
      params.filter = `circle:${filter.lon},${filter.lat},${radius}`; // Circle format: lon,lat,radius(meters)
    } else {
        console.warn('⚠️ fetchGeoapifyData called without valid bbox or lat/lon filter.');
        return []; // Cannot search without a location filter
    }

    // Make the API request
    const response = await axios.get(GEOAPIFY_API_URL, { params, timeout: 15000 }); // Increased timeout to 15s

    // Handle empty or invalid response
    if (!response.data?.features?.length) return [];

    // Filter out results that don't have a name property
    const validFeatures = response.data.features.filter(feature =>
      feature.properties?.name
    );

    // Map Geoapify features to our Place schema structure
    return validFeatures.map((feature) => {
      const props = feature.properties;
      const name = props.name_international?.en || props.name; // Prioritize international English name
      // Determine the main category (e.g., 'tourism' from 'tourism.sights')
      const mainCategory = (props.categories && props.categories[0].split('.')[0]) || 'general';
      // Generate a basic English description
      const { description } = generateEnglishContent(name, props.categories || [], destination.name);
      // Create intelligent image URL query parts
      const queryName = name.split(',')[0].trim();
      const queryDest = (destination.city || destination.name).split(',')[0].trim();
      const intelligentImageUrl = `https://source.unsplash.com/800x600/?${encodeURIComponent(queryName)},${encodeURIComponent(queryDest)}`;

      // Return object matching Place schema structure
      return {
        name: name,
        description: description, // Basic description
        detailedDescription: '', // To be filled by enrichPlaceData later
        location: { type: 'Point', coordinates: [props.lon, props.lat] },
        address: props.formatted || `${destination.city || destination.name}, ${destination.country || ''}`.trim(), // Formatted address or construct one
        category: mainCategory, // Assign the determined main category
        // Provide random fallback rating/reviews if API doesn't return them
        rating: props.rating || (Math.random() * (4.5 - 3.0) + 3.0).toFixed(1),
        reviews: props.reviews || Math.floor(Math.random() * 100 + 10),
        imageUrl: intelligentImageUrl, // Default image URL based on name/destination
        website: props.website || '',
        openingHours: props.opening_hours || 'Not available',
        tags: props.categories || [], // Store all Geoapify categories as tags
        source: 'Geoapify',
        xid: props.place_id, // Geoapify's unique place ID
        phone: props.contact?.phone || '',
        destination: destination.name, // The original search query or geocoded name
        country: destination.country,
        city: destination.city,
        rawData: props, // Keep the raw API response data for potential future use or details generation
      };
    });
  } catch (error) {
    // Log detailed error information
    console.error(`❌ Geoapify API error for categories "${categories}" near ${filter.lat || 'bbox'},${filter.lon || ''}:`, error.message);
    if (error.code === 'ECONNABORTED') {
        console.error(" -> Request timed out.");
    } else if (error.response) {
        console.error(` -> API Response Status: ${error.response.status}`);
        if (error.response.status === 400 && error.response.data) {
            console.error(` -> API Error Data: ${JSON.stringify(error.response.data)}`);
        }
    }
    return []; // Return empty array on timeout or error to prevent sync failure
  }
};

// Enriches place data with details and Wikipedia summary
const enrichPlaceData = async (place, destination) => {
  if (!place) return null; // Handle null input defensively
  try {
    // 1. Generate baseline details from existing place data and categories/tags
    place.details = generateEnglishPlaceDetails(place, destination);

    // 2. Attempt Wikipedia Enrichment
    const wikipediaData = await fetchWikipediaSummary(place.name, destination.name); // Pass geocoded destination name
    if (wikipediaData) {
      // Use Wikipedia extract for detailed description if available
      place.detailedDescription = wikipediaData.extract || place.detailedDescription;
      // Use Wikipedia description if available and potentially more concise
      place.description = wikipediaData.description || place.description;
      // Use Wikipedia thumbnail if available (often better quality)
      if (wikipediaData.thumbnail?.source) {
        place.imageUrl = wikipediaData.thumbnail.source; // Overwrite default Unsplash URL
      }
      // Add Wikipedia page URL
      place.wikipediaUrl = wikipediaData.content_urls?.desktop?.page;
    } else if (!place.detailedDescription || place.detailedDescription.startsWith('Detailed information')) {
      // If Wikipedia failed and detailed description is still the generic default, generate a better fallback
      const { detailedDescription: fallbackDetailed } = generateEnglishContent(place.name, place.tags, destination.name);
      place.detailedDescription = fallbackDetailed;
    }

    // 3. Update lastSynced timestamp
    place.lastSynced = new Date();

    return place; // Return the enriched place object
  } catch (error) {
    console.error(`❌ Enrichment failed critically for "${place.name}":`, error.message);
    // Return the partially enriched place even on critical failure to avoid losing the base data
    return place;
  }
};

// --- Helper to Generate Default Rooms Array for a Hotel ---
const generateDefaultHotelRooms = (basePrice = 1500) => {
    const rooms = [];
    const roomTypes = [
        { type: "Standard Double", capacity: 2, count: 15, floorPrefix: '1', priceMultiplier: 1.0, priceVariance: 500 },
        { type: "Deluxe King", capacity: 2, count: 8, floorPrefix: '2', priceMultiplier: 1.5, priceVariance: 800 },
        { type: "Family Suite", capacity: 4, count: 3, floorPrefix: '3', priceMultiplier: 2.2, priceVariance: 1000 }
    ];

    roomTypes.forEach(rt => {
        for (let i = 1; i <= rt.count; i++) {
            rooms.push({
                roomNumber: `${rt.floorPrefix}${String(i).padStart(2, '0')}`, // e.g., 101, 201, 301
                type: rt.type,
                capacity: rt.capacity,
                // Calculate price with base, multiplier, and random variance
                pricePerNight: Math.round(basePrice * rt.priceMultiplier + Math.random() * rt.priceVariance)
            });
        }
    });

    return rooms; // Returns an array of individual room objects
};
// --- End Helper ---


// Main function to sync places based on query or coordinates
const syncPlaces = async (searchQuery = null, coordinates = null) => {
    try {
        // Check for API key
        if (!GEOAPIFY_API_KEY) {
            console.error('❌ GEOAPIFY_KEY environment variable is missing.');
            return [];
        }
        // Determine display name for logging
        const queryDisplayName = searchQuery || (coordinates ? `${coordinates.lat},${coordinates.lon}` : 'default');
        console.log(`🌍 Syncing places for query: ${queryDisplayName}`);

        let destination = {}; // Object to hold geocoded destination info (name, lat, lon, bbox, etc.)

        // --- Geocoding Logic ---
        if (searchQuery) {
            try {
                console.log(`🌐 Geocoding "${searchQuery}" (Attempt 1: Precise - type=city)...`);
                let geocodeResponse = await axios.get('https://api.geoapify.com/v1/geocode/search', { params: { text: searchQuery, apiKey: GEOAPIFY_API_KEY, limit: 1, lang: 'en', type: 'city' }, timeout: 8000 });
                // If precise city search fails, try a broader search
                if (!geocodeResponse.data.features?.length) {
                    console.log('⚠️ Precise geocoding failed. Retrying (Attempt 2: Broader search)...');
                    geocodeResponse = await axios.get('https://api.geoapify.com/v1/geocode/search', { params: { text: searchQuery, apiKey: GEOAPIFY_API_KEY, limit: 1, lang: 'en' }, timeout: 8000 });
                }
                // Process successful geocoding result
                if (geocodeResponse.data.features?.length > 0) {
                    const props = geocodeResponse.data.features[0].properties;
                    destination = {
                        name: props.formatted || props.name || searchQuery, // Use formatted name or fallback
                        lat: props.lat,
                        lon: props.lon,
                        country: props.country,
                        city: props.city || props.county || props.state, // Best guess for city
                        bbox: props.bbox // Bounding box for area search
                    };
                    console.log(`📍 Geocoded "${searchQuery}" as "${destination.name}" at ${props.lat}, ${props.lon}`);
                } else {
                    console.warn(`⚠️ Geocoding failed twice for "${searchQuery}". Cannot sync effectively.`);
                    return []; // Stop sync if geocoding fails
                }
            } catch (error) {
                console.error(`❌ Geocoding failed critically for "${searchQuery}":`, error.message);
                return []; // Stop sync on critical geocoding error
            }
        } else if (coordinates) {
            // Use provided coordinates directly
            destination = { name: `Area near ${coordinates.lat},${coordinates.lon}`, lat: coordinates.lat, lon: coordinates.lon };
            console.log(`📍 Using provided coordinates: ${coordinates.lat}, ${coordinates.lon}`);
        } else {
            // Fallback to a default destination if neither query nor coords provided
            destination = { name: 'Paris, France', lat: 48.8566, lon: 2.3522, bbox: [2.224, 48.815, 2.469, 48.902] };
            console.log(`📍 No query or coordinates provided. Using default destination: Paris`);
        }
        // --- End Geocoding Logic ---

        const processedXids = new Set(); // Track unique place IDs found
        let attractions = []; // Array to hold fetched place data before enrichment

        // --- Fetching Logic (Phase 1: Bbox, Phase 2: Radius Fallback) ---
        // Phase 1: Search within the bounding box if available (good for cities)
        if (destination.bbox) {
            console.log('Phase 1: 🏙️ Performing urban search (using bounding box)...');
            const urbanCategories = 'tourism.sights,entertainment.museum,building.historic,commercial.shopping_mall,religion';
            attractions = await fetchGeoapifyData({ bbox: destination.bbox }, urbanCategories, destination);
            console.log(`✅ Phase 1: Found ${attractions.length} attractions via bbox.`);
            // Add found XIDs to the set to avoid duplicates later
            attractions.forEach((place) => processedXids.add(place.xid));
        }

        // Phase 2: If bbox results are few or bbox wasn't available, perform a radius search
        // Check if MINIMUM_RESULTS_THRESHOLD constant is met and lat/lon are available
        if (attractions.length < MINIMUM_RESULTS_THRESHOLD && destination.lat && destination.lon) {
            const searchType = destination.bbox ? 'Phase 2 (Fallback)' : 'Phase 1'; // Adjust log message based on context
            console.log(`⚠️ ${searchType}: Bbox results insufficient or N/A (${attractions.length}). Starting Regional Radius Search (25km)...`);
            // Define categories for broader regional search
            const regionalCategories = 'tourism.sights,leisure.park,natural,beach,religion';
            // Fetch data using circle filter
            const regionalAttractions = await fetchGeoapifyData({ lat: destination.lat, lon: destination.lon, radius: 25000 }, regionalCategories, destination);
            console.log(`✅ ${searchType}: Found ${regionalAttractions.length} attractions via radius.`);
            // Add new, unique attractions found in radius search to the main list
            regionalAttractions.forEach((place) => {
                if (!processedXids.has(place.xid)) {
                    attractions.push(place);
                    processedXids.add(place.xid);
                }
            });
        } else if (!destination.lat || !destination.lon) {
            // Warn if radius search cannot be performed
            console.warn('⚠️ Cannot perform radius search without valid latitude/longitude.');
        }
        // --- End Fetching Logic ---

        console.log(`✨ Total unique attractions found after all phases: ${attractions.length}`);
        let allPlaces = []; // Array to hold final, saved Place documents

        if (attractions.length > 0) {
            // --- Enrichment Phase ---
            console.log(`⏳ Enriching ${attractions.length} attractions with details and Wikipedia data...`);
            // Process enrichments in parallel for speed
            const enrichmentPromises = attractions.map(attraction =>
                enrichPlaceData(attraction, destination).catch(error => {
                    // Log error but allow Promise.allSettled to continue
                    console.error(`❌ Error enriching ${attraction.name} during parallel processing:`, error.message);
                    return null; // Return null on failure for filtering later
                })
            );
            // Wait for all enrichment promises to settle (either succeed or fail)
            const enrichedResults = await Promise.allSettled(enrichmentPromises);
            // Filter out failures and extract successfully enriched place objects
            const successfullyEnriched = enrichedResults
                .filter(result => result.status === 'fulfilled' && result.value)
                .map(result => result.value);
            console.log(`✅ Enrichment settled. ${successfullyEnriched.length} successfully processed.`);
            // --- End Enrichment Phase ---

            // --- Database Saving Phase ---
            console.log(`💾 Saving ${successfullyEnriched.length} enriched attractions to DB (Place collection)...`);
            // Use processInBatches to save documents efficiently
            await processInBatches(successfullyEnriched, async (itemDetails) => {
                try {
                    // Basic validation before attempting save
                    if (!itemDetails?.name || !itemDetails?.destination) {
                        console.warn(`⚠️ Skipping save for item missing name/destination:`, itemDetails?.xid || 'Unknown XID');
                        return;
                    }
                    // Ensure category is set if somehow missed earlier
                     if (!itemDetails.category) {
                       itemDetails.category = (itemDetails.tags && itemDetails.tags[0]?.split('.')[0]) || 'general';
                    }
                    // Use findOneAndUpdate with upsert: updates if xid exists, inserts if not
                    const place = await Place.findOneAndUpdate(
                        { xid: itemDetails.xid }, // Match document by unique external ID (xid)
                        { $set: itemDetails }, // Set all fields from the enriched itemDetails
                        {
                            upsert: true, // Create document if it doesn't exist
                            new: true, // Return the updated/new document
                            setDefaultsOnInsert: true, // Apply schema defaults on insert
                            runValidators: true // Run schema validators on update/insert
                        }
                    );
                    // Add the saved document (as plain object) to the result array
                    allPlaces.push(place.toObject());
                } catch (dbError) {
                    console.error(`❌ DB error saving place "${itemDetails?.name}":`, dbError.message);
                    // Continue processing next item even if one fails
                }
            }, 10); // Process DB operations in batches of 10
            // --- End Database Saving Phase ---
        }

        console.log(`✅ Sync finished. Synced ${allPlaces.length} places total for "${queryDisplayName}"`);
        return allPlaces; // Return the array of saved Place documents
    } catch (error) {
        console.error(`❌ Top-level error in syncPlaces for "${searchQuery || 'coordinates'}":`, error.message);
        throw error; // Rethrow critical errors to be handled by the caller (e.g., placeController)
    }
};

// Syncs hotels for a destination and saves them to the Place collection
const syncHotels = async (destinationName, lat, lng) => {
  try {
    // Check prerequisites
    if (!GEOAPIFY_API_KEY) { console.error('❌ GEOAPIFY_KEY missing'); return []; }
    if (!destinationName || isNaN(parseFloat(lat)) || isNaN(parseFloat(lng))) {
        console.warn('⚠️ syncHotels requires destination name, valid lat, and lng.'); return [];
    }
    console.log(`🏨 Syncing hotels for "${destinationName}" near ${lat},${lng}...`);
    // Create destination context for fetchGeoapifyData
    const destContext = { name: destinationName, city: destinationName, lat: lat, lon: lng };

    // Fetch raw hotel data using the helper function
    const hotelsRaw = await fetchGeoapifyData(
        { lat, lon: lng, radius: 15000 }, // Search within 15km radius
        'accommodation.hotel', // Geoapify category for hotels
        destContext
    );
    console.log(`Fetched ${hotelsRaw.length} raw hotel results.`);

    let savedPlaces = []; // Array to hold successfully saved Place documents
    if (hotelsRaw.length > 0) {
        // Process fetched hotels in batches
        await processInBatches(hotelsRaw, async (itemDetails) => {
            try {
                // --- Prepare item for saving as a Place ---
                itemDetails.category = 'hotel'; // Explicitly set the category to 'hotel'
                // Generate a relevant image URL using Unsplash
                itemDetails.imageUrl = `https://source.unsplash.com/800x600/?hotel,${encodeURIComponent(itemDetails.city || itemDetails.destination)},${encodeURIComponent(itemDetails.name.split(',')[0])}`;
                itemDetails.lastSynced = new Date(); // Update sync timestamp

                // --- Generate and Add Default Individual Rooms Array ---
                // This ensures the 'rooms' field exists with individual room data
                itemDetails.rooms = generateDefaultHotelRooms(); // Use the helper function
                console.log(`[Sync Hotels] Generated ${itemDetails.rooms.length} default rooms for ${itemDetails.name}`);
                // ---

                // --- Save to PLACE Collection using upsert ---
                const place = await Place.findOneAndUpdate(
                    { xid: itemDetails.xid }, // Find by external ID
                    { $set: itemDetails },    // Set/update all fields
                    { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true } // Options
                );
                // ---
                savedPlaces.push(place.toObject()); // Add saved place to results
            } catch (dbError) {
                console.error(`❌ DB error saving hotel "${itemDetails.name}" as Place:`, dbError.message);
                // Continue with the next item in the batch
            }
        }, 10); // Process in batches of 10
    }
    console.log(`✅ Synced ${savedPlaces.length} hotels (as Places with default rooms) for "${destinationName}".`);
    return savedPlaces; // Return the array of saved Place documents representing hotels
  } catch (error) {
    // Log top-level errors in this function
    console.error(`❌ Error in syncHotels function for "${destinationName}":`, error.message);
    return []; // Return empty array on failure
  }
};
// --- End syncHotels Update ---


// Syncs transportation options and saves them to the Place collection
const syncTransportation = async (destinationName, lat, lng) => {
    try {
        // Check prerequisites
        if (!GEOAPIFY_API_KEY) { console.error('❌ GEOAPIFY_KEY missing'); return []; }
        if (!destinationName || isNaN(parseFloat(lat)) || isNaN(parseFloat(lng))) {
            console.warn('⚠️ syncTransportation requires destination name, valid lat, and lng.'); return [];
        }
        console.log(`🚆 Syncing transportation for "${destinationName}" near ${lat},${lng}...`);

        // Prepare context and filter for API calls
        const destContext = { name: destinationName, city: destinationName, lat: lat, lon: lng };
        const filter = { lat, lon: lng, radius: 25000 }; // Search within 25km

        // --- Fetch Different Transport Types ---
        // Fetch Airports
        console.log(" -> Fetching airports...");
        const airportCategory = 'airport';
        const airportsRaw = await fetchGeoapifyData(filter, airportCategory, destContext);
        console.log(` <- Fetched ${airportsRaw.length} airport results.`);
        // Set category explicitly for airports
        airportsRaw.forEach(item => item.category = 'airport');

        // Fetch Stations (includes train, bus stations etc. via Geoapify category)
        console.log(" -> Fetching stations (using building.transportation)...");
        const stationCategory = 'building.transportation';
        const stationsRaw = await fetchGeoapifyData(filter, stationCategory, destContext);
        console.log(` <- Fetched ${stationsRaw.length} station results.`);
         // Set a generic 'station' category for these items
         stationsRaw.forEach(item => item.category = 'station');
         // --- End Fetching ---

        // --- Combine and Deduplicate Results ---
        const combinedItemsRaw = [...airportsRaw];
        const processedXids = new Set(airportsRaw.map(a => a.xid)); // Keep track of processed IDs
        stationsRaw.forEach(station => {
            // Add station only if its xid hasn't been processed already (avoids duplicates)
            if (!processedXids.has(station.xid)) {
                combinedItemsRaw.push(station);
                processedXids.add(station.xid);
            }
        });
        console.log(`Combined unique transport hubs found: ${combinedItemsRaw.length}`);
        // --- End Combining ---

        let savedPlaces = []; // Array for successfully saved Place documents
        if (combinedItemsRaw.length > 0) {
            console.log(`💾 Saving ${combinedItemsRaw.length} transport items (as Places)...`)
            // Process saving in batches
            await processInBatches(combinedItemsRaw, async (itemDetails) => {
                try {
                    // --- Prepare item for saving as Place ---
                    // Determine a more specific image category for Unsplash query
                    let imgCategory = 'station'; // Default
                    if (itemDetails.category === 'airport') {
                         imgCategory = 'airport';
                    } else if (Array.isArray(itemDetails.tags)) { // Check tags for railway/bus clues
                        if (itemDetails.tags.some(tag => tag.includes('railway'))) imgCategory = 'train station';
                        else if (itemDetails.tags.some(tag => tag.includes('bus'))) imgCategory = 'bus station';
                    }
                    // Generate image URL
                    itemDetails.imageUrl = `https://source.unsplash.com/800x600/?${encodeURIComponent(imgCategory)},${encodeURIComponent(itemDetails.name.split(',')[0])}`;
                    itemDetails.lastSynced = new Date(); // Update sync time

                    // --- Save to PLACE Collection ---
                    const place = await Place.findOneAndUpdate(
                        { xid: itemDetails.xid }, // Find by external ID
                        { $set: itemDetails }, // itemDetails already has .category set
                        { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true } // Options
                    );
                    // ---
                    savedPlaces.push(place.toObject()); // Add saved Place to results
                } catch (dbError) {
                    console.error(`❌ DB error saving transport "${itemDetails.name}" as Place:`, dbError.message);
                    // Continue with next item
                }
            }, 10); // Batch size 10
        }
        console.log(`✅ Synced ${savedPlaces.length} transportation options (as Places) for "${destinationName}".`);
        return savedPlaces; // Return array of saved Place documents
    } catch (error) {
        console.error(`❌ Error in syncTransportation function for "${destinationName}":`, error.message);
        return []; // Return empty array on failure
    }
};
// --- End syncTransportation Update ---

// Export the sync functions
module.exports = {
  syncPlaces,
  syncHotels,
  syncTransportation,
};