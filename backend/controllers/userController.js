// controllers/userController.js
const User = require('../models/User');
const Place = require('../models/Place');
const mongoose = require('mongoose');

/**
 * @desc    Get user's wishlist
 * @route   GET /api/user/wishlist
 * @access  Private
 */
exports.getWishlist = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id)
            .populate({
                path: 'savedPlaces',
                model: 'Place',
                select: '_id xid name description imageUrl rating reviews destination category tags' // Select fields to return
            });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json(user.savedPlaces);

    } catch (error) {
        console.error('[Get Wishlist Error]:', error);
        next(error);
    }
};

/**
 * @desc    Add a place to user's wishlist
 * @route   PUT /api/user/wishlist/add
 * @access  Private
 */
exports.addToWishlist = async (req, res, next) => {
    try {
        const { placeId } = req.body;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(placeId)) {
            return res.status(400).json({ message: 'Invalid Place ID' });
        }

        // Check if the place exists
        const place = await Place.findById(placeId);
        if (!place) {
            return res.status(404).json({ message: 'Place not found' });
        }

        // Use $addToSet to add the placeId to the savedPlaces array
        // $addToSet automatically prevents duplicates
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $addToSet: { savedPlaces: placeId } },
            { new: true, runValidators: true }
        ).select('savedPlaces'); // Only select the savedPlaces array

        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json({
            message: 'Place added to wishlist',
            savedPlaces: updatedUser.savedPlaces // Return the updated list of IDs
        });

    } catch (error) {
        console.error('[Add to Wishlist Error]:', error);
        next(error);
    }
};

/**
 * @desc    Remove a place from user's wishlist
 * @route   PUT /api/user/wishlist/remove
 * @access  Private
 */
exports.removeFromWishlist = async (req, res, next) => {
    try {
        const { placeId } = req.body;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(placeId)) {
            return res.status(400).json({ message: 'Invalid Place ID' });
        }
        
        // Use $pull to remove the placeId from the savedPlaces array
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $pull: { savedPlaces: placeId } },
            { new: true, runValidators: true }
        ).select('savedPlaces'); // Only select the savedPlaces array

        if (!updatedUser) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.status(200).json({
            message: 'Place removed from wishlist',
            savedPlaces: updatedUser.savedPlaces // Return the updated list of IDs
        });

    } catch (error) {
        console.error('[Remove from Wishlist Error]:', error);
        next(error);
    }
};