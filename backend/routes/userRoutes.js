// routes/userRoutes.js
const express = require('express');
const {
    getWishlist,
    addToWishlist,
    removeFromWishlist
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware'); // Middleware to protect routes

const router = express.Router();

// --- Routes Mounted under /api/user ---

// Get the user's wishlist
router.get('/wishlist', protect, getWishlist);

// Add an item to the wishlist
router.put('/wishlist/add', protect, addToWishlist);

// Remove an item from the wishlist
router.put('/wishlist/remove', protect, removeFromWishlist);

module.exports = router;