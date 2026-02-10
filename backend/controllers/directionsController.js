// controllers/directionsController.js
require('dotenv').config();
const axios = require('axios');

const GEOAPIFY_API_KEY = process.env.GEOAPIFY_KEY;
const GEOAPIFY_ROUTE_URL = 'https://api.geoapify.com/v1/routing';

/**
 * @desc    Get routing information (distance and coordinates)
 * @route   GET /api/directions
 * @access  Public
 */
exports.getDirections = async (req, res, next) => {
    // Added 'mode' to the destructured query
    const { startLat, startLng, endLat, endLng, mode = 'drive' } = req.query;

    if (!startLat || !startLng || !endLat || !endLng) {
        return res.status(400).json({ message: 'Missing required coordinates (startLat, startLng, endLat, endLng).' });
    }

    // Validate the mode
    const validModes = ['drive', 'walk', 'bicycle', 'transit'];
    if (!validModes.includes(mode)) {
        return res.status(400).json({ message: 'Invalid travel mode specified.' });
    }

    if (!GEOAPIFY_API_KEY) {
        console.error('[Directions] GEOAPIFY_KEY environment variable is missing.');
        return res.status(500).json({ message: 'Server configuration error.' });
    }

    try {
        console.log(`[Directions] Fetching route from ${startLat},${startLng} to ${endLat},${endLng} via ${mode}`);
        
        const params = {
            waypoints: `${startLat},${startLng}|${endLat},${endLng}`,
            mode: mode, // Use the mode from the query
            apiKey: GEOAPIFY_API_KEY
        };

        const response = await axios.get(GEOAPIFY_ROUTE_URL, { params, timeout: 10000 });

        // --- BUGFIX #3 ---
        // Check for empty "no route found" response BEFORE trying to access data
        if (!response.data || !response.data.features || response.data.features.length === 0) {
            console.warn(`[Directions] No route found by Geoapify for mode: ${mode}`);
            // Return a 404 Not Found, which is more accurate than a 500
            return res.status(404).json({ message: `No ${mode} route could be found.` });
        }
        // --- END BUGFIX ---

        const route = response.data.features[0];
        const routeProperties = route.properties;

        // Geoapify's 'transit' mode can return multiple legs/segments
        let allCoordinates = [];
        if (mode === 'transit' && route.geometry.coordinates) {
            // For transit, geometry is an array of coordinate arrays (one for each leg)
            route.geometry.coordinates.forEach(leg => {
                allCoordinates.push(...leg);
            });
        } else if (route.geometry.coordinates && route.geometry.coordinates[0]) {
            // For other modes, it's a single array of coordinates
            allCoordinates = route.geometry.coordinates[0];
        }

        if (allCoordinates.length === 0) {
            console.warn(`[Directions] Route geometry was empty for mode: ${mode}`);
            return res.status(404).json({ message: `A route was found, but it contained no valid path.` });
        }

        // We need to swap [lng, lat] to [lat, lng] for Leaflet (which your Map.js uses)
        const leafletCoordinates = allCoordinates.map(coord => [coord[1], coord[0]]);

        const distanceInMeters = routeProperties.distance;
        const timeInSeconds = routeProperties.time;

        res.json({
            distance: (distanceInMeters / 1000).toFixed(2), // in Kilometers
            time: Math.round(timeInSeconds / 60), // in Minutes
            routeCoordinates: leafletCoordinates, // [lat, lng]
        });

    } catch (error) {
        // --- BUGFIX #2 ---
        // Smartly handle API errors instead of crashing
        if (error.response && error.response.status === 400) {
            // This is likely the "distance too long" error
            const apiErrorMessage = error.response.data?.message || 'The API returned a bad request.';
            console.warn(`[Directions] Geoapify API Error (400): ${apiErrorMessage}`);
            
            if (apiErrorMessage.includes('Too long distance')) {
                // Send a friendly error to the frontend
                const limit = (mode === 'walk' || mode === 'bicycle') ? '100km' : 'an unknown limit';
                return res.status(400).json({ message: `${mode.charAt(0).toUpperCase() + mode.slice(1)} directions are not available for distances over ${limit}.` });
            }
            // Send the generic API error
            return res.status(400).json({ message: apiErrorMessage });
        }
        
        // Handle other errors (like 500s from Geoapify or timeouts)
        console.error('[Directions Error]:', error.message);
        next(error);
    }
};