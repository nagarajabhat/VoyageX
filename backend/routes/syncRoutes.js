const express = require('express');
const { syncPlaces, syncHotels, syncTransportation, enqueuePlaceSync, enqueueHotelSync, enqueueTransportSync } = require('../ingestion/openTripMapWorker');

const router = express.Router();

// Trigger sync (e.g., for admin, add auth if needed)
router.post('/', async (req, res, next) => {
  try {
    const { query, coordinates, type = 'places' } = req.body;
    if (type === 'places') {
      await enqueuePlaceSync(query, coordinates?.lat, coordinates?.lon);
    } else if (type === 'hotels') {
      await enqueueHotelSync(query, coordinates?.lat, coordinates?.lon);
    } else if (type === 'transportation') {
      await enqueueTransportSync(query, coordinates?.lat, coordinates?.lon);
    }
    res.json({ message: 'Sync enqueued' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;