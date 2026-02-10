// models/booking.js
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
    hotel: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Place' // Reference to the Place document (the hotel)
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User' // Reference to the User document
    },
    checkInDate: {
        type: Date,
        required: true
    },
    checkOutDate: {
        type: Date,
        required: true
    },
    guests: {
        type: Number,
        required: true,
        min: 1
    },
    totalPrice: {
        type: Number,
        required: true,
        min: 0
    },
    numberOfNights: {
        type: Number,
        required: true,
        min: 1
    },

    // --- REPLACED roomType with roomNumber ---
    roomNumber: { // Stores the specific room identifier booked (e.g., '101', '205A')
        type: String,
        required: true,
        trim: true
    },
    // ---

    status: {
        type: String,
        required: true,
        enum: ['pending_payment', 'confirmed', 'cancelled', 'completed'],
        default: 'pending_payment'
    },
    paymentIntentId: { // Optional: Link to Stripe Payment Intent ID
        type: String,
        index: true
    },
    paymentStatus: { // Optional: Track payment status separately
        type: String,
        enum: ['pending', 'succeeded', 'failed'],
        default: 'pending'
    }
}, {
    timestamps: true // Adds createdAt and updatedAt automatically
});

// --- Indexes (Updated) ---
// Index for finding bookings related to a specific user
bookingSchema.index({ user: 1, createdAt: -1 });
// Index for quickly finding conflicting bookings for any room in a hotel
bookingSchema.index({ hotel: 1, checkInDate: 1, checkOutDate: 1 });
// More specific index for checking conflicts for a PARTICULAR room number
bookingSchema.index({ hotel: 1, roomNumber: 1, checkInDate: 1, checkOutDate: 1 });


// --- Validation ---
// Ensure checkOutDate is strictly after checkInDate
bookingSchema.pre('validate', function(next) {
    if (this.checkInDate && this.checkOutDate && this.checkOutDate <= this.checkInDate) {
        next(new Error('Check-out date must be after check-in date'));
    } else {
        next();
    }
});

module.exports = mongoose.model('Booking', bookingSchema);