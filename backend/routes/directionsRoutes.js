// routes/directionsRoutes.js
const express = require('express');
const router = express.Router();
const { getDirections } = require('../controllers/directionsController');

// --- Route Mounted under /api/directions ---

router.get('/', getDirections);

module.exports = router;