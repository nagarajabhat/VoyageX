// controllers/bookingController.js
const Booking = require('../models/booking');
const Place = require('../models/Place');
const mongoose = require('mongoose');

// --- Helper: Get Set of Booked Room Numbers for a Date Range ---
const getBookedRoomNumbers = async (hotelId, checkIn, checkOut) => {
    // Find bookings that overlap with the requested dates for the given hotel
    const overlappingBookings = await Booking.find({
        hotel: hotelId, // Ensure hotelId is the ObjectId
        status: { $in: ['confirmed', 'pending_payment'] }, // Consider only active or pending bookings
        $or: [ // Standard date overlap conditions
            { checkInDate: { $lt: checkOut, $gte: checkIn } }, // Booking starts within the requested period
            { checkOutDate: { $gt: checkIn, $lte: checkOut } }, // Booking ends within the requested period
            { $and: [{ checkInDate: { $lte: checkIn } }, { checkOutDate: { $gte: checkOut } }] } // Booking completely envelops the requested period
        ]
    }).select('roomNumber'); // Only retrieve the room number field

    // Return a Set of booked room numbers for efficient checking (O(1) lookups)
    return new Set(overlappingBookings.map(b => b.roomNumber));
};


// --- Controller Functions ---

/**
 * Check availability by iterating through individual rooms.
 * Returns a list of available rooms matching guest criteria.
 */
const checkHotelAvailability = async (req, res, next) => {
    const { id: hotelIdentifier } = req.params; // Identifier can be _id or xid from the URL
    const { startDate, endDate, guests } = req.query; // Get required query parameters
    const numGuests = parseInt(guests); // Convert guests to a number

    console.log(`--- [Check Availability START] ---`);
    console.log(`Identifier: ${hotelIdentifier}, Dates: ${startDate} to ${endDate}, Guests: ${guests}`);

    // --- Input Validations ---
    if (!startDate || !endDate || !guests) {
        return res.status(400).json({ message: 'Start date, end date, and guest count are required.' });
    }
    if (isNaN(numGuests) || numGuests < 1) {
        return res.status(400).json({ message: 'Invalid number of guests.' });
    }
    if (!hotelIdentifier) {
        return res.status(400).json({ message: 'Hotel ID is required.' });
    }
    // ---

    try {
        // Convert date strings to Date objects
        const checkIn = new Date(startDate);
        const checkOut = new Date(endDate);
        // Validate date range
        if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime()) || checkOut <= checkIn) {
            return res.status(400).json({ message: 'Invalid date range.' });
        }

        // --- Smart Hotel Lookup (by _id or xid) ---
        let hotel;
        // Check if the identifier is a valid MongoDB ObjectId
        if (mongoose.Types.ObjectId.isValid(hotelIdentifier)) {
            console.log(`[Check Availability] Looking up hotel by ObjectId: ${hotelIdentifier}`);
            // Find by ObjectId and select only name and rooms fields
            hotel = await Place.findById(hotelIdentifier).select('name rooms').lean();
        } else {
            // Assume it's an external ID (xid)
            console.log(`[Check Availability] Looking up hotel by xid: ${hotelIdentifier}`);
            // Find by xid and select only name and rooms fields
            hotel = await Place.findOne({ xid: hotelIdentifier }).select('name rooms').lean();
        }
        // --- End Smart Lookup ---

        // --- Validate Hotel and Rooms Data ---
        // Check if hotel was found and has a valid, non-empty rooms array
        if (!hotel || !hotel.rooms || !Array.isArray(hotel.rooms) || hotel.rooms.length === 0) {
            console.error(`[Check Availability] Hotel details or INDIVIDUAL room data not found for identifier: ${hotelIdentifier}`);
            console.log(`--- [Check Availability END - No Rooms Data] ---`);
            // Return 404 Not Found status
            return res.status(404).json({ message: 'Hotel details or individual room information not found.' });
        }
        // Ensure hotel._id is available (it should be if found by findById or findOne)
        if (!hotel._id) {
             console.error(`[Check Availability] Hotel found but missing _id for identifier: ${hotelIdentifier}`);
             console.log(`--- [Check Availability END - Missing _id] ---`);
             return res.status(500).json({ message: 'Internal server error finding hotel ID.' });
        }
        console.log(`[Check Availability] Hotel Found (ID: ${hotel._id}, Name: ${hotel.name}) with ${hotel.rooms.length} individual rooms defined.`);
        // --- End Validation ---


        // Filter the hotel's rooms to find those that meet the guest capacity requirement
        const suitableRooms = hotel.rooms.filter(room => room.capacity >= numGuests);
        // If no rooms have sufficient capacity
        if (suitableRooms.length === 0) {
            console.log(`[Check Availability] No rooms found with capacity >= ${numGuests} for Hotel ${hotel._id}`);
            console.log(`--- [Check Availability END - No Suitable Rooms] ---`);
            // Return JSON indicating unavailability due to capacity
            return res.json({
                available: false,
                availableRooms: [], // Send empty array
                message: "No rooms available for the specified number of guests."
            });
        }
        console.log(`[Check Availability] Found ${suitableRooms.length} suitable rooms for ${numGuests} guests.`);

        // Get a Set containing the room numbers already booked during the requested dates
        const bookedRoomNumbers = await getBookedRoomNumbers(hotel._id, checkIn, checkOut); // Use the hotel's ObjectId
        console.log(`[Check Availability] Booked room numbers for Hotel ${hotel._id}:`, Array.from(bookedRoomNumbers));

        // --- Find ALL suitable rooms that are NOT booked ---
        const availableRoomsList = []; // Initialize empty list for available rooms
        // Iterate through each room that meets the capacity requirement
        for (const room of suitableRooms) {
            console.log(` -> Checking Room Number "${room.roomNumber}" (Type: ${room.type}, Capacity: ${room.capacity})...`);
            // Check if this room number is in the Set of booked rooms
            if (!bookedRoomNumbers.has(room.roomNumber)) {
                console.log(` --> Room Number "${room.roomNumber}" IS available.`);
                // Calculate price details for this specific available room
                const diffTime = Math.abs(checkOut - checkIn); // Time difference in milliseconds
                const numberOfNights = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // Calculate nights
                const totalPrice = numberOfNights * room.pricePerNight; // Calculate total price
                // Add the details of this available room to the list
                availableRoomsList.push({
                    roomNumber: room.roomNumber,
                    roomType: room.type, // Include room type for display
                    pricePerNight: room.pricePerNight,
                    capacity: room.capacity,
                    totalPrice: totalPrice,
                    numberOfNights: numberOfNights // Include nights for consistency
                });
            } else {
                // Log if the room is already booked
                console.log(` --> Room Number "${room.roomNumber}" is already booked.`);
            }
        }
        // --- End Finding Available Rooms ---

        // --- Respond based on whether any available rooms were found ---
        if (availableRoomsList.length > 0) {
            // If one or more rooms are available
            console.log(`[Booking Check] Found ${availableRoomsList.length} available room(s) for Hotel ${hotel._id}`);
            console.log(`--- [Check Availability END - Success] ---`);
            // Return success status and the list of available rooms
            return res.json({
                available: true,
                availableRooms: availableRoomsList // Send the full list to the frontend
            });
        } else {
            // If all suitable rooms were already booked
            console.log(`[Booking Check] All suitable rooms are booked for Hotel ${hotel._id}`);
            console.log(`--- [Check Availability END - All Suitable Booked] ---`);
            // Return unavailable status and specific message
            return res.json({
                available: false,
                availableRooms: [], // Send empty array
                message: "Selected dates are fully booked for the required guest capacity."
            });
        }
        // --- End Response ---

    } catch (error) {
        // Handle any unexpected errors during the process
        console.error(`[Booking Check Error] Hotel Identifier ${hotelIdentifier}:`, error);
        console.log(`--- [Check Availability END - Error] ---`);
        next(error); // Pass error to the global Express error handler
    }
};

/**
 * Create a new booking for a specific room number, performing a final check.
 */
const createBooking = async (req, res, next) => {
    // Check if user is authenticated via protect middleware
    if (!req.user || !req.user.id) {
        console.error('[Create Booking] CRITICAL: User not authenticated! Middleware might have failed.');
        return res.status(401).json({ message: 'Authentication required.' });
    }
    console.log(`--- [Create Booking START] ---`);
    const userId = req.user.id;
    // Destructure expected data from request body, including roomNumber
    const { hotelId, checkInDate, checkOutDate, guests, totalPrice, numberOfNights, roomNumber } = req.body;
    console.log(`User ID: ${userId}, Hotel ID: ${hotelId}, Room #: ${roomNumber}, Dates: ${checkInDate}-${checkOutDate}, Guests: ${guests}`);

    // --- Input Validation ---
    if (!hotelId || !checkInDate || !checkOutDate || !guests || totalPrice === undefined || !numberOfNights || !roomNumber) {
        return res.status(400).json({ message: 'Missing required booking details (hotelId, dates, guests, price, nights, roomNumber).' });
    }
    // Booking creation MUST use the internal MongoDB _id obtained from the Place detail page
    if (!mongoose.Types.ObjectId.isValid(hotelId)) {
        return res.status(400).json({ message: 'Invalid Hotel ID format provided for booking creation. Internal ID required.' });
    }
    // Validate dates
    const checkIn = new Date(checkInDate);
    const checkOut = new Date(checkOutDate);
    if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime()) || checkOut <= checkIn) {
        return res.status(400).json({ message: 'Invalid date range provided.' });
    }
    // Validate guest count
    const numGuests = parseInt(guests);
    if (isNaN(numGuests) || numGuests < 1) {
        return res.status(400).json({ message: 'Invalid number of guests provided.' });
    }
    // Basic validation for roomNumber (ensure it's a non-empty string)
    if (typeof roomNumber !== 'string' || roomNumber.trim() === '') {
        return res.status(400).json({ message: 'Invalid room number provided.' });
    }
    // --- End Validation ---

    try {
        // --- Final Availability Check (Critical step to prevent double booking) ---
        console.log(`[Create Booking] Final check for room number "${roomNumber}" at Hotel ${hotelId}...`);

        // 1. Verify the specific room exists at the hotel and meets capacity (using hotel's ObjectId)
        const hotel = await Place.findById(hotelId).select('rooms').lean(); // Fetch hotel rooms using ObjectId
        // Find the specific room within the hotel's rooms array
        const roomDetails = hotel?.rooms?.find(r => r.roomNumber === roomNumber);

        // If the room number doesn't exist in the hotel's data
        if (!roomDetails) {
            console.error(`[Create Booking] Invalid room number "${roomNumber}" for Hotel ${hotelId}.`);
            console.log(`--- [Create Booking END - Invalid Room Number] ---`);
            return res.status(400).json({ message: `Invalid room number "${roomNumber}" for this hotel.` });
        }
        // If the room's capacity is less than the requested number of guests
        if (roomDetails.capacity < numGuests) {
            console.error(`[Create Booking] Room number "${roomNumber}" (capacity ${roomDetails.capacity}) cannot accommodate ${numGuests} guests for Hotel ${hotelId}.`);
            console.log(`--- [Create Booking END - Capacity Exceeded] ---`);
            return res.status(400).json({ message: `Room number "${roomNumber}" cannot accommodate ${numGuests} guests.` });
        }

        // 2. Check if this specific room number is already booked for the requested dates (using hotel's ObjectId)
        const bookedRoomNumbers = await getBookedRoomNumbers(hotelId, checkIn, checkOut); // Use hotel's ObjectId
        // If the requested roomNumber is found in the set of already booked rooms
        if (bookedRoomNumbers.has(roomNumber)) {
            console.warn(`[Create Booking] CONFLICT DETECTED for room number "${roomNumber}" at Hotel ${hotelId}. It was booked concurrently.`);
            console.log(`--- [Create Booking END - Conflict] ---`);
            // Use 409 Conflict status code for concurrent booking attempts
            return res.status(409).json({ message: `Sorry, room number "${roomNumber}" became unavailable just now. Please check availability again.` });
        }
        // If checks pass, confirm availability
        console.log(`[Create Booking] Availability confirmed for room number "${roomNumber}".`);
        // --- End Final Check ---

        // --- Create Booking Record ---
        console.log(`[Create Booking] Creating booking record...`);
        // Create a new Booking document instance
        const newBooking = new Booking({
            hotel: hotelId, // Should be the ObjectId
            user: userId,
            checkInDate: checkIn,
            checkOutDate: checkOut,
            guests: numGuests,
            totalPrice: parseFloat(totalPrice), // Ensure price is stored as a number
            numberOfNights: parseInt(numberOfNights), // Ensure nights is stored as a number
            roomNumber: roomNumber, // Save the specific room number being booked
            status: 'pending_payment' // Initial status before payment
        });

        // Save the new booking document to the database
        const savedBooking = await newBooking.save();
        console.log(`[Create Booking] Booking ${savedBooking._id} saved successfully for room ${roomNumber}.`);
        console.log(`--- [Create Booking END - Success] ---`);
        // --- End Create Booking ---

        // --- Respond with Success ---
        // Send 201 Created status and booking details
        res.status(201).json({
            bookingId: savedBooking._id,
            status: savedBooking.status,
            message: 'Booking created successfully. Proceed to payment.'
        });
        // --- End Response ---

    } catch (error) {
        // Handle potential errors during the process (e.g., database errors)
        console.error(`[Create Booking] Error for User ${userId}, Hotel ${hotelId}, Room ${roomNumber}:`, error);
        console.log(`--- [Create Booking END - Error] ---`);
        // Handle Mongoose validation errors specifically
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: error.message });
        }
        // Pass other errors to the global Express error handler
        next(error);
    }
};


// Simulate creating a payment intent (No changes needed for room logic)
const createPaymentIntent = async (req, res, next) => {
    const { amount, currency = 'usd', bookingId } = req.body; // Expects amount in cents
     // Validate input
     if (amount === undefined || !bookingId) {
        return res.status(400).json({ message: 'Amount (in cents) and bookingId are required.' });
     }
     if (!mongoose.Types.ObjectId.isValid(bookingId)) {
        return res.status(400).json({ message: 'Invalid Booking ID format.' });
     }
    try {
        // --- Simulation ---
        console.log(`Simulating Payment Intent for Booking ${bookingId}, Amount ${amount} ${currency}`);
        const clientSecret = `sim_pi_${bookingId}_secret_${Math.random().toString(36).substring(2)}`;
        // --- End Simulation ---
        res.json({ clientSecret });
    } catch (error) {
        console.error(`[Payment Intent Error] Booking ${bookingId}:`, error);
        next(error); // Pass error to global handler
    }
};

// Get bookings for the logged-in user (No major changes needed)
const getUserBookings = async (req, res, next) => {
    // Assumes 'protect' middleware adds req.user containing the user's ID
    if (!req.user || !req.user.id) {
        return res.status(401).json({ message: 'Authentication required.' });
    }
    const userId = req.user.id;
    console.log(`[Get User Bookings] Fetching bookings for User ID: ${userId}`);
    try {
        // Find all bookings associated with the user ID
        const bookings = await Booking.find({ user: userId })
            .populate({
                path: 'hotel', // Populate the referenced Place document (the hotel)
                select: 'name address imageUrl rating' // Select specific fields from the Place document
            })
            .sort({ checkInDate: -1 }); // Sort bookings by check-in date, newest first

        console.log(`[Get User Bookings] Found ${bookings.length} bookings for User ID: ${userId}`);
        // The response bookings will now include the `roomNumber` field directly
        res.json(bookings);

    } catch (error) {
        console.error(`[Get User Bookings Error] User ${userId}:`, error);
        next(error); // Pass error to global handler
    }
};

// --- NEW CANCELLATION FUNCTION ---
/**
 * Cancel a booking. Requires authentication.
 * Only allows cancelling 'confirmed' or 'pending_payment' bookings.
 * Verifies that the user owns the booking.
 */
const cancelBooking = async (req, res, next) => {
    // Ensure user is authenticated via protect middleware
    if (!req.user || !req.user.id) {
        return res.status(401).json({ message: 'Authentication required.' });
    }
    const userId = req.user.id;
    const { bookingId } = req.params; // Get booking ID from URL parameter (e.g., /api/bookings/123xyz/cancel)

    console.log(`--- [Cancel Booking START] ---`);
    console.log(`User ID: ${userId}, Attempting to cancel Booking ID: ${bookingId}`);

    // Validate the booking ID format
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
        console.log(`[Cancel Booking] Invalid booking ID format: ${bookingId}`);
        console.log(`--- [Cancel Booking END - Invalid ID] ---`);
        return res.status(400).json({ message: 'Invalid booking ID format.' });
    }

    try {
        // Find the booking by its MongoDB ObjectId
        const booking = await Booking.findById(bookingId);

        // Check if the booking exists
        if (!booking) {
            console.log(`[Cancel Booking] Booking not found for ID: ${bookingId}`);
            console.log(`--- [Cancel Booking END - Not Found] ---`);
            return res.status(404).json({ message: 'Booking not found.' });
        }

        // --- Security Check: Verify the booking belongs to the logged-in user ---
        if (booking.user.toString() !== userId) {
            console.warn(`[Cancel Booking] FORBIDDEN: User ${userId} attempted to cancel booking ${bookingId} owned by ${booking.user.toString()}`);
            console.log(`--- [Cancel Booking END - Forbidden] ---`);
            // Return 403 Forbidden if user doesn't own the booking
            return res.status(403).json({ message: 'You are not authorized to cancel this booking.' });
        }
        // ---

        // Check if the booking is in a state that allows cancellation
        if (booking.status !== 'confirmed' && booking.status !== 'pending_payment') {
            console.log(`[Cancel Booking] Booking ${bookingId} is already ${booking.status} and cannot be cancelled.`);
            console.log(`--- [Cancel Booking END - Not Cancellable] ---`);
            return res.status(400).json({ message: `This booking cannot be cancelled (Current Status: ${booking.status}).` });
        }

        // --- Perform Cancellation ---
        // Future Enhancement: Add logic here for potential refunds if payment was 'succeeded'
        // This would likely involve interacting with a payment provider API (e.g., Stripe)
        if (booking.paymentStatus === 'succeeded') {
             console.log(`[Cancel Booking] Note: Booking ${bookingId} was paid. Real refund logic would be triggered here.`);
             // Example: await stripe.refunds.create({ payment_intent: booking.paymentIntentId });
             // booking.paymentStatus = 'refunded'; // Update status after successful refund
        } else if (booking.status === 'pending_payment') {
             // If cancelling before payment, mark payment as failed
             booking.paymentStatus = 'failed';
        }

        // Update the main booking status to 'cancelled'
        booking.status = 'cancelled';

        // Save the updated booking document
        const updatedBooking = await booking.save();
        console.log(`[Cancel Booking] Booking ${bookingId} successfully cancelled by User ${userId}. New status: ${updatedBooking.status}`);
        console.log(`--- [Cancel Booking END - Success] ---`);
        // --- End Cancellation ---

        // Respond with success message and the updated booking object
        res.json({ message: 'Booking successfully cancelled.', booking: updatedBooking });

    } catch (error) {
        // Handle any unexpected errors during find or save operations
        console.error(`[Cancel Booking] Error for User ${userId}, Booking ${bookingId}:`, error);
        console.log(`--- [Cancel Booking END - Error] ---`);
        next(error); // Pass error to global Express error handler
    }
};
// --- END CANCELLATION FUNCTION ---


// --- NEW PAYMENT CONFIRMATION FUNCTION ---
/**
 * @desc    Confirm a booking's payment
 * @route   PUT /api/bookings/:bookingId/confirm
 * @access  Private
 */
const confirmBookingPayment = async (req, res, next) => {
    // Ensure user is authenticated
    if (!req.user || !req.user.id) {
        return res.status(401).json({ message: 'Authentication required.' });
    }
    const userId = req.user.id;
    const { bookingId } = req.params;

    console.log(`--- [Confirm Payment START] ---`);
    console.log(`User ID: ${userId}, Confirming Booking ID: ${bookingId}`);

    // Validate ID
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
        console.log(`[Confirm Payment] Invalid booking ID format: ${bookingId}`);
        return res.status(400).json({ message: 'Invalid booking ID format.' });
    }

    try {
        // Find the booking
        const booking = await Booking.findById(bookingId);

        // Check if booking exists
        if (!booking) {
            console.log(`[Confirm Payment] Booking not found for ID: ${bookingId}`);
            return res.status(404).json({ message: 'Booking not found.' });
        }

        // Security Check: Verify booking belongs to the logged-in user
        if (booking.user.toString() !== userId) {
            console.warn(`[Confirm Payment] FORBIDDEN: User ${userId} attempted to confirm booking ${bookingId} owned by ${booking.user.toString()}`);
            return res.status(403).json({ message: 'You are not authorized to update this booking.' });
        }

        // Check if the booking is in the correct state
        if (booking.status !== 'pending_payment') {
            console.log(`[Confirm Payment] Booking ${bookingId} is already ${booking.status}.`);
            return res.status(400).json({ message: `Booking is already ${booking.status}.` });
        }

        // --- Update Status ---
        booking.status = 'confirmed';
        booking.paymentStatus = 'succeeded';
        // In a real app, you'd also save a paymentIntentId from Stripe/etc.
        // booking.paymentIntentId = req.body.paymentIntentId || 'sim_payment_id';

        const updatedBooking = await booking.save();
        console.log(`[Confirm Payment] Booking ${bookingId} successfully confirmed by User ${userId}.`);
        console.log(`--- [Confirm Payment END - Success] ---`);

        // Respond with the fully populated, updated booking
        const populatedBooking = await Booking.findById(updatedBooking._id)
            .populate({
                path: 'hotel',
                select: 'name address imageUrl rating'
            });
            
        res.json({ message: 'Booking confirmed successfully.', booking: populatedBooking });

    } catch (error) {
        console.error(`[Confirm Payment] Error for User ${userId}, Booking ${bookingId}:`, error);
        next(error);
    }
};
// --- END NEW FUNCTION ---


// Export all controller functions
module.exports = {
    checkHotelAvailability,
    createBooking,
    createPaymentIntent,
    getUserBookings,
    cancelBooking,
    confirmBookingPayment // Export the new function
};