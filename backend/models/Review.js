// models/Review.js
const mongoose = require('mongoose');
const Place = require('./Place'); // Import Place model to update it

const reviewSchema = new mongoose.Schema({
    text: {
        type: String,
        required: [true, 'Review text is required'],
        trim: true,
        maxlength: [1000, 'Review text cannot exceed 1000 characters']
    },
    rating: {
        type: Number,
        required: [true, 'A rating between 1 and 5 is required'],
        min: 1,
        max: 5
    },
    images: {
        type: [String], // Array of image paths
        validate: [v => v.length <= 5, 'Cannot upload more than 5 images']
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User'
    },
    place: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Place'
    }
}, {
    timestamps: true
});

// Prevent a user from submitting more than one review per place
reviewSchema.index({ place: 1, user: 1 }, { unique: true });

// Static method to calculate average rating for a place
reviewSchema.statics.calculateAverageRating = async function(placeId) {
    console.log(`[Review Model] Calculating average rating for Place ID: ${placeId}`);

    // This is an aggregation pipeline
    const stats = await this.aggregate([
        {
            $match: { place: placeId } // Filter reviews for the specific place
        },
        {
            $group: {
                _id: '$place', // Group them by placeId
                reviewCount: { $sum: 1 }, // Count the number of reviews
                averageRating: { $avg: '$rating' } // Calculate the average rating
            }
        }
    ]);

    try {
        if (stats.length > 0) {
            // If stats were calculated, update the Place document
            await Place.findByIdAndUpdate(placeId, {
                reviews: stats[0].reviewCount,
                rating: stats[0].averageRating
            });
            console.log(`[Review Model] Updated Place ${placeId}: ${stats[0].reviewCount} reviews, ${stats[0].averageRating} average rating.`);
        } else {
            // If no reviews are left (e.g., the last one was deleted), reset to 0
            await Place.findByIdAndUpdate(placeId, {
                reviews: 0,
                rating: 0 // Default to 0, or you could use a different default like 4.5
            });
            console.log(`[Review Model] No reviews found for ${placeId}. Resetting stats to 0.`);
        }
    } catch (err) {
        console.error('[Review Model] Error updating Place stats:', err);
    }
};

// --- Middleware Hooks ---

// Call calculateAverageRating after a new review is saved
reviewSchema.post('save', function() {
    // 'this.constructor' refers to the Model (Review)
    // 'this.place' refers to the placeId on the document that was just saved
    this.constructor.calculateAverageRating(this.place);
});

// Call calculateAverageRating *before* a review is removed
// We use 'pre' for remove because we need the 'placeId' before it's gone
reviewSchema.pre('deleteOne', { document: true, query: false }, async function(next) {
    // Store the placeId on 'this' so the 'post' middleware can access it
    this.placeId = this.place;
    next();
});

reviewSchema.post('deleteOne', { document: true, query: false }, async function() {
    // 'this.constructor' refers to the Model (Review)
    // 'this.placeId' was saved in the 'pre' hook
    if (this.placeId) {
        await this.constructor.calculateAverageRating(this.placeId);
    }
});


module.exports = mongoose.model('Review', reviewSchema);