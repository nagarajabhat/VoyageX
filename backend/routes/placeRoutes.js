const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Place = require('../models/Place');

const {
  searchPlaces,
  // getPlaceById is now handled inline below
  getHotels,
  getTransportation,
  // getSearchSuggestions is handled inline
  getFeaturedDestinations,
  getPlacesByCategory,
  getPopularPlaces,
  clearSearchCache
} = require('../controllers/placeController');

const {
  checkHotelAvailability
} = require('../controllers/bookingController');


// Suggestions endpoint (Unchanged)
router.get('/suggestions', async (req, res) => {
  try {
    const { query } = req.query;
    if (!query || query.length < 2) {
      return res.status(400).json({ message: 'Query must be at least 2 characters long' });
    }
    
    const suggestions = await Place.find({
      $or: [
        { name: { $regex: `^${query}`, $options: 'i' } },
        { destination: { $regex: `^${query}`, $options: 'i' } }
      ]
    })
      .select('name destination')
      .limit(10)
      .lean();
    
    const allSuggestions = [
      ...suggestions.map(s => s.name),
      ...suggestions.map(s => s.destination).filter(Boolean)
    ];
    
    const uniqueSuggestions = [...new Set(allSuggestions)]
      .filter(name => name && name.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 10)
      .map(name => ({ name }));
    
    console.log(`[Suggestions] Found ${uniqueSuggestions.length} for "${query}"`);
    res.json(uniqueSuggestions);
  } catch (err) {
    console.error('[Suggestions] Error:', err.message);
    res.status(500).json({ message: 'Failed to fetch suggestions' });
  }
});

// Main routes (Unchanged)
router.get('/search', searchPlaces);
router.get('/hotels', getHotels);
router.get('/transportation', getTransportation);
router.get('/featured', getFeaturedDestinations);
router.get('/popular', getPopularPlaces);
router.get('/category', getPlacesByCategory);
router.post('/clear-cache', clearSearchCache);


// Availability route (Unchanged)
router.get('/:id/availability', checkHotelAvailability);


// --- ✨ THIS IS THE FIX ---
// This route now smartly handles both _id and xid
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    let place;

    // 1. Check if the ID is a valid MongoDB ObjectId
    if (mongoose.Types.ObjectId.isValid(id)) {
      console.log(`[GetPlace] Searching by ObjectId: ${id}`);
      place = await Place.findById(id);
    } else {
      // 2. If not, assume it's an 'xid' and search by that
      console.log(`[GetPlace] Searching by xid: ${id}`);
      place = await Place.findOne({ xid: id });
    }

    // 3. If still no place, return 404
    if (!place) {
      console.log(`[GetPlace] Place not found for ID: ${id}`);
      return res.status(404).json({ message: 'Place not found.' });
    }

    // 4. (Optional) Increment Popularity
    place.incrementPopularity();
    await place.save();
    
    console.log(`[GetPlace] Found place: ${place.name}`);
    res.json(place);

  } catch (error) {
    console.error(`[getPlaceById Error] ID: ${req.params.id}`, error);
    next(error);
  }
});
// --- End Fix ---

module.exports = router;