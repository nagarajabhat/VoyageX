// routes/reviewRoutes.js
const express = require('express');
const {
    createReview,
    getReviewsForPlace,
    deleteReview,
    // --- ✨ NEW IMPORT ---
    updateReview
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware'); // Middleware to protect routes

const router = express.Router();

// --- Routes Mounted under /api/reviews ---

// Get all reviews for a specific place (by Place ID)
// POST a new review for a specific place (by Place ID)
router.route('/place/:placeId')
    .get(getReviewsForPlace)
    .post(protect, createReview);

// Delete a specific review (by Review ID)
// --- ✨ ADDED PUT ROUTE ---
router.route('/:reviewId')
    .put(protect, updateReview) // Update a review
    .delete(protect, deleteReview); // 'protect' ensures only logged-in users can delete

module.exports = router;