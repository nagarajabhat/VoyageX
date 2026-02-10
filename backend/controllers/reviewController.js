// controllers/reviewController.js
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Review = require('../models/Review');
const Place = require('../models/Place');
const mongoose = require('mongoose');

// --- Multer Configuration for Review Images ---
const reviewUploadPath = 'Uploads/reviews/';
fs.mkdirSync(path.join(__dirname, '..', reviewUploadPath), { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, reviewUploadPath);
    },
    filename: (req, file, cb) => {
        const placeId = req.params.placeId || 'unknown';
        const userId = req.user ? req.user.id : 'guest';
        const uniqueSuffix = `${placeId}-${userId}-${Date.now()}${path.extname(file.originalname)}`;
        cb(null, uniqueSuffix);
    }
});

const fileFilter = (req, file, cb) => {
    const validTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (validTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Only JPEG, PNG, GIF, and WEBP images are allowed'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB file size limit
}).array('images', 5); // 'images' is the field name from FormData

// --- Controller Functions ---

/**
 * @desc    Create a new review for a place
 * @route   POST /api/reviews/place/:placeId
 * @access  Private (requires login)
 */
exports.createReview = (req, res, next) => {
    upload(req, res, async (err) => {
        if (err) {
            if (err instanceof multer.MulterError) {
                if (err.code === 'LIMIT_FILE_SIZE') {
                    return res.status(400).json({ message: 'File too large. Max 10MB allowed.' });
                }
                return res.status(400).json({ message: `File upload error: ${err.message}` });
            } else if (err) {
                return res.status(400).json({ message: err.message });
            }
        }

        try {
            const { placeId } = req.params;
            const { text, rating } = req.body;
            const userId = req.user.id;

            if (!mongoose.Types.ObjectId.isValid(placeId)) {
                return res.status(400).json({ message: 'Invalid Place ID.' });
            }
            if (!text || !rating) {
                return res.status(400).json({ message: 'Please provide a rating and review text.' });
            }
            const numRating = Number(rating);
            if (isNaN(numRating) || numRating < 1 || numRating > 5) {
                return res.status(400).json({ message: 'Rating must be a number between 1 and 5.' });
            }

            const place = await Place.findById(placeId);
            if (!place) {
                return res.status(404).json({ message: 'Place not found.' });
            }

            const existingReview = await Review.findOne({ place: placeId, user: userId });
            if (existingReview) {
                return res.status(400).json({ message: 'You have already reviewed this place.' });
            }

            const imagePaths = req.files ? req.files.map(file => `/uploads/reviews/${file.filename}`) : [];

            const newReview = new Review({
                text: text,
                rating: numRating,
                images: imagePaths,
                user: userId,
                place: placeId
            });

            await newReview.save(); 

            const savedReview = await Review.findById(newReview._id).populate('user', 'name profilePhoto');

            res.status(201).json(savedReview);

        } catch (error) {
            console.error('[Create Review Error]:', error);
            if (error.code === 11000) {
                 return res.status(400).json({ message: 'You have already reviewed this place.' });
            }
            next(error);
        }
    });
};

/**
 * @desc    Get all reviews for a specific place
 * @route   GET /api/reviews/place/:placeId
 * @access  Public
 */
exports.getReviewsForPlace = async (req, res, next) => {
    try {
        const { placeId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(placeId)) {
            return res.status(400).json({ message: 'Invalid Place ID.' });
        }

        const reviews = await Review.find({ place: placeId })
            .populate('user', 'name profilePhoto')
            .sort({ createdAt: -1 }); 

        res.status(200).json(reviews);

    } catch (error) {
        console.error('[Get Reviews Error]:', error);
        next(error);
    }
};

// --- ✨ NEW UPDATE FUNCTION (ITEM 5) ---
/**
 * @desc    Update a review (text and rating only)
 * @route   PUT /api/reviews/:reviewId
 * @access  Private (Owner of review)
 */
exports.updateReview = async (req, res, next) => {
    try {
        const { reviewId } = req.params;
        const { text, rating } = req.body;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({ message: 'Invalid Review ID.' });
        }

        // Find the review
        const review = await Review.findById(reviewId);
        if (!review) {
            return res.status(404).json({ message: 'Review not found.' });
        }

        // Check if the logged-in user is the owner
        if (review.user.toString() !== userId) {
            return res.status(403).json({ message: 'User not authorized to update this review.' });
        }

        // Validate new data
        if (!text || !rating) {
            return res.status(400).json({ message: 'Please provide a rating and review text.' });
        }
        const numRating = Number(rating);
        if (isNaN(numRating) || numRating < 1 || numRating > 5) {
            return res.status(400).json({ message: 'Rating must be a number between 1 and 5.' });
        }

        // Update the review
        review.text = text;
        review.rating = numRating;
        // Note: We are not handling image updates on edit for simplicity.
        // To do that, we would need to run multer middleware here too.

        await review.save(); // This will trigger the 'post-save' hook to update Place rating

        // Populate user info for the frontend
        const updatedReview = await Review.findById(review._id).populate('user', 'name profilePhoto');
        
        res.status(200).json(updatedReview);

    } catch (error) {
        console.error('[Update Review Error]:', error);
        next(error);
    }
};
// --- END NEW FUNCTION ---


/**
 * @desc    Delete a review
 * @route   DELETE /api/reviews/:reviewId
 * @access  Private (Owner of review)
 */
exports.deleteReview = async (req, res, next) => {
    try {
        const { reviewId } = req.params;
        const userId = req.user.id;

        if (!mongoose.Types.ObjectId.isValid(reviewId)) {
            return res.status(400).json({ message: 'Invalid Review ID.' });
        }

        const review = await Review.findById(reviewId);

        if (!review) {
            return res.status(404).json({ message: 'Review not found.' });
        }

        if (review.user.toString() !== userId) {
            return res.status(403).json({ message: 'User not authorized to delete this review.' });
        }

        if (review.images && review.images.length > 0) {
            review.images.forEach(imagePath => {
                const fullPath = path.join(__dirname, '..', imagePath.substring(1));
                fs.unlink(fullPath, (err) => {
                    if (err) {
                        console.error(`[Delete Review] Failed to delete image ${fullPath}:`, err);
                    } else {
                        console.log(`[Delete Review] Deleted image ${fullPath}`);
                    }
                });
            });
        }
        
        await review.deleteOne();

        res.status(200).json({ message: 'Review deleted successfully.' });

    } catch (error) {
        console.error('[Delete Review Error]:', error);
        next(error);
    }
};