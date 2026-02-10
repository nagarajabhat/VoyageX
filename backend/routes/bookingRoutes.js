// routes/bookingRoutes.js
const express = require('express');
const {
    createBooking,
    createPaymentIntent,
    getUserBookings,
    cancelBooking,
    confirmBookingPayment // Import the new function
} = require('../controllers/bookingController');
const { protect } = require('../middleware/authMiddleware'); // Middleware to protect routes

const router = express.Router();

// --- Routes Mounted under /api/bookings ---

// Create a new booking (Requires authentication)
// POST /api/bookings
router.post('/', protect, createBooking);

// Get bookings for the currently logged-in user (Requires authentication)
// GET /api/bookings/my-bookings
router.get('/my-bookings', protect, getUserBookings);

// Create a payment intent for a booking (Requires authentication)
// POST /api/bookings/create-payment-intent
router.post('/create-payment-intent', protect, createPaymentIntent);

// --- NEW CONFIRMATION ROUTE ---
// Confirm a specific booking's payment (Requires authentication)
// PUT /api/bookings/:bookingId/confirm
router.put('/:bookingId/confirm', protect, confirmBookingPayment);
// ---

// Cancel a specific booking (Requires authentication)
// PUT /api/bookings/:bookingId/cancel
router.put('/:bookingId/cancel', protect, cancelBooking);
// ---

module.exports = router;