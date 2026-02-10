// src/pages/MyBookingsPage.js
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
// Import confirmBookingPayment
import { getUserBookings, cancelBooking, confirmBookingPayment } from '../api/Places';
import { Link, useNavigate } from 'react-router-dom';
// Import CreditCardIcon
import { CalendarIcon, UsersIcon, BanknotesIcon, MapPinIcon, TrashIcon, CreditCardIcon } from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';

// --- Helper Components ---
const LoadingSpinner = () => (
    <div className="min-h-[200px] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
    </div>
);

const ErrorDisplay = ({ message }) => (
    <div className="text-center p-8 bg-red-50 rounded-xl max-w-md mx-auto mt-10 shadow-sm border border-red-100">
        <h2 className="text-xl font-bold text-red-700 mb-2">Oops! Something went wrong.</h2>
        <p className="text-gray-600">{message || 'Could not fetch data. Please try again later.'}</p>
    </div>
);
// --- End Helper Components ---


// --- Booking Card Component ---
// Added onConfirmSuccess prop
const BookingCard = ({ booking, onCancelSuccess, onConfirmSuccess }) => {
    const [isCancelling, setIsCancelling] = useState(false);
    const [isConfirming, setIsConfirming] = useState(false); // State for payment confirmation
    const [actionError, setActionError] = useState(null);
    const { token } = useAuth();
    const navigate = useNavigate();

    const formatDate = (dateString) => {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    };

    const hotelName = booking.hotel?.name || 'Hotel details unavailable';
    const hotelAddress = booking.hotel?.address || 'Address unavailable';
    const hotelImageUrl = booking.hotel?.imageUrl || 'https://source.unsplash.com/400x250/?hotel,building,architecture';
    const hotelId = booking.hotel?._id || null;

    const handleCancel = async () => {
        if (!window.confirm(`Are you sure you want to cancel your booking for ${hotelName} (Room ${booking.roomNumber})? This action cannot be undone.`)) {
            return;
        }

        setIsCancelling(true);
        setActionError(null);

        try {
            if (!token) {
                 console.error("Authentication token missing during cancellation attempt.");
                 navigate('/login');
                 throw new Error("Authentication token missing. Please log in again.");
            }
            const result = await cancelBooking(booking._id, token);
            console.log('Cancellation successful:', result.message);
            onCancelSuccess(booking._id); // Call parent to remove from state

        } catch (err) {
            console.error("Cancellation failed:", err.message);
            setActionError(err.message || "Could not cancel booking at this time. Please try again.");
            setIsCancelling(false);
        }
    };

    // --- NEW HANDLER FOR PAYMENT ---
    const handleConfirmPayment = async () => {
        setIsConfirming(true);
        setActionError(null);

        try {
            if (!token) {
                 console.error("Authentication token missing during payment confirmation.");
                 navigate('/login');
                 throw new Error("Authentication token missing. Please log in again.");
            }
            // Call the new API function
            const result = await confirmBookingPayment(booking._id, token);
            console.log('Payment confirmation successful:', result.message);
            onConfirmSuccess(result.booking); // Call parent to update state

        } catch (err) {
            console.error("Payment confirmation failed:", err.message);
            setActionError(err.message || "Could not confirm payment. Please try again.");
            setIsConfirming(false);
        }
    };
    // --- END NEW HANDLER ---

    const isCancellable = booking.status === 'confirmed' || booking.status === 'pending_payment';
    const isPendingPayment = booking.status === 'pending_payment';

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -50, height: 0, transition: { duration: 0.3 } }}
            layout
            transition={{ duration: 0.3 }}
            className="bg-white rounded-xl shadow-md overflow-hidden border border-gray-100 flex flex-col md:flex-row hover:shadow-lg transition-shadow duration-200"
        >
            <img src={hotelImageUrl} alt={hotelName} className="w-full md:w-1/3 h-48 md:h-auto object-cover flex-shrink-0" loading="lazy" />
            <div className="p-4 md:p-6 flex-grow flex flex-col justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-gray-800 mb-1">{hotelName}</h3>
                    <p className="text-sm font-medium text-gray-600 mb-1">Room #{booking.roomNumber}</p>
                    <p className="text-xs text-gray-500 mb-3 flex items-center">
                        <MapPinIcon className="h-3 w-3 mr-1 inline-block flex-shrink-0"/> {hotelAddress}
                    </p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-gray-700 mb-4">
                        <div className="flex items-center">
                            <CalendarIcon className="h-4 w-4 mr-2 text-blue-600 flex-shrink-0" />
                            <span>{formatDate(booking.checkInDate)} - {formatDate(booking.checkOutDate)}</span>
                        </div>
                         <div className="flex items-center">
                            <UsersIcon className="h-4 w-4 mr-2 text-blue-600 flex-shrink-0" />
                            <span>{booking.guests} guest{booking.guests > 1 ? 's' : ''}</span>
                        </div>
                         <div className="flex items-center">
                            <BanknotesIcon className="h-4 w-4 mr-2 text-green-600 flex-shrink-0" />
                            <span>Total: ${booking.totalPrice.toFixed(2)}</span>
                        </div>
                         <div className="flex items-center capitalize">
                            <span className={`h-2 w-2 rounded-full mr-2 flex-shrink-0 ${
                                booking.status === 'confirmed' ? 'bg-green-500' :
                                booking.status === 'pending_payment' ? 'bg-yellow-500' :
                                booking.status === 'cancelled' ? 'bg-red-500' :
                                booking.status === 'completed' ? 'bg-blue-500' : 'bg-gray-400'
                            }`}></span>
                            {booking.status.replace('_', ' ')}
                        </div>
                    </div>
                </div>
                <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center">
                    {hotelId ? (
                        <Link to={`/place/${hotelId}`} className="text-xs text-blue-600 hover:underline font-medium">View Hotel Details</Link>
                    ) : (
                        <span className="text-xs text-gray-400">Hotel details unavailable</span>
                    )}

                    <div className="flex items-center space-x-4">
                        {/* --- NEW PAYMENT BUTTON --- */}
                        {isPendingPayment && (
                            <button
                                onClick={handleConfirmPayment}
                                disabled={isConfirming}
                                className="flex items-center text-xs text-green-600 hover:text-green-800 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors duration-150"
                                aria-label={`Confirm payment for booking at ${hotelName}`}
                            >
                                {isConfirming ? (
                                    <>
                                    <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-green-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Processing...
                                    </>
                                ) : (
                                    <>
                                    <CreditCardIcon className="h-4 w-4 mr-1" /> Complete Payment
                                    </>
                                )}
                            </button>
                        )}
                        
                        {/* CANCELLATION BUTTON */}
                        {isCancellable && (
                            <button
                                onClick={handleCancel}
                                disabled={isCancelling}
                                className="flex items-center text-xs text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors duration-150"
                                aria-label={`Cancel booking for room ${booking.roomNumber} at ${hotelName}`}
                            >
                                {isCancelling ? (
                                    <>
                                    <svg className="animate-spin -ml-1 mr-1 h-3 w-3 text-red-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Cancelling...
                                    </>
                                ) : (
                                    <>
                                    <TrashIcon className="h-3 w-3 mr-1" /> Cancel Booking
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                </div>
                {actionError && <p className="text-xs text-red-500 mt-2 text-right">{actionError}</p>}
            </div>
        </motion.div>
    );
};
// --- End Booking Card ---

// --- Tour Package Booking Card Component ---
const TourPackageBookingCard = ({ booking, onCancel }) => {
    const formatDate = (dateString) => {
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Date(dateString).toLocaleDateString('en-US', options);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -50, height: 0, transition: { duration: 0.3 } }}
            layout
            transition={{ duration: 0.3 }}
            className="bg-gradient-to-br from-blue-600/10 to-purple-600/10 border border-blue-400/30 rounded-xl shadow-md overflow-hidden flex flex-col md:flex-row hover:shadow-lg transition-shadow duration-200"
        >
            <img src={booking.packageImage || 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80'} alt={booking.packageName} className="w-full md:w-1/3 h-48 md:h-auto object-cover flex-shrink-0" loading="lazy" />
            <div className="p-4 md:p-6 flex-grow flex flex-col justify-between">
                <div>
                    <h3 className="text-lg font-semibold text-white mb-1">{booking.packageName}</h3>
                    <p className="text-sm font-medium text-gray-300 mb-1">{booking.packageType === 'visa-free' ? 'Visa-Free Package' : 'Group Tour Package'}</p>
                    <p className="text-xs text-gray-400 mb-3">Booking ID: {booking.id}</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-gray-300 mb-4">
                        <div className="flex items-center">
                            <CalendarIcon className="h-4 w-4 mr-2 text-blue-400 flex-shrink-0" />
                            <span>{formatDate(booking.startDate)}</span>
                        </div>
                        <div className="flex items-center">
                            <UsersIcon className="h-4 w-4 mr-2 text-blue-400 flex-shrink-0" />
                            <span>{booking.travelers} traveler{booking.travelers > 1 ? 's' : ''}</span>
                        </div>
                        <div className="flex items-center">
                            <BanknotesIcon className="h-4 w-4 mr-2 text-green-400 flex-shrink-0" />
                            <span>Total: ${booking.totalCost.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center capitalize">
                            <span className="h-2 w-2 rounded-full mr-2 flex-shrink-0 bg-green-400"></span>
                            {booking.status}
                        </div>
                    </div>
                    {booking.specialRequests && (
                        <p className="text-xs text-gray-400 italic">Notes: {booking.specialRequests}</p>
                    )}
                </div>
                <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center">
                    <span className="text-xs text-gray-400">
                        Booked on {formatDate(booking.bookingDate)}
                    </span>
                    <button
                        onClick={() => onCancel(booking.id)}
                        className="text-xs text-red-400 hover:text-red-300 font-medium transition-colors"
                    >
                        <TrashIcon className="h-4 w-4 inline mr-1" /> Cancel
                    </button>
                </div>
            </div>
        </motion.div>
    );
};
// --- End Tour Package Booking Card ---


// --- Main MyBookingsPage Component ---
const MyBookingsPage = () => {
    const { token, loading: authLoading } = useAuth();
    const navigate = useNavigate();
    const [bookings, setBookings] = useState([]);
    const [tourPackageBookings, setTourPackageBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('hotels'); // 'hotels' or 'tours'

    const fetchBookings = useCallback(async () => {
        if (!token) return;
        setLoading(true);
        setError(null);
        try {
            const data = await getUserBookings(token);
            // Filter out "cancelled" bookings so they don't appear on load.
            const activeBookings = data.filter(booking => booking.status !== 'cancelled');
            setBookings(activeBookings);
        } catch (err) {
            console.error("Fetch bookings error:", err.message);
            setError(err.message || "Failed to load your bookings. Please try refreshing.");
        } finally {
            setLoading(false);
        }
    }, [token]);

    // Load tour package bookings from localStorage
    useEffect(() => {
        const savedBookings = JSON.parse(localStorage.getItem('tourPackageBookings') || '[]');
        setTourPackageBookings(savedBookings);
    }, []);

    useEffect(() => {
        if (!authLoading) {
            if (!token) {
                navigate('/login');
            } else {
                fetchBookings();
            }
        }
    }, [token, navigate, authLoading, fetchBookings]);

    const handleCancelSuccess = (cancelledBookingId) => {
        setBookings(currentBookings =>
            currentBookings.filter(booking => booking._id !== cancelledBookingId)
        );
        console.log(`Booking ${cancelledBookingId} removed from local state.`);
    };

    // --- NEW HANDLER TO UPDATE STATE ON CONFIRMATION ---
    const handleConfirmSuccess = (updatedBooking) => {
        setBookings(currentBookings =>
            currentBookings.map(booking =>
                booking._id === updatedBooking._id ? updatedBooking : booking
            )
        );
        console.log(`Booking ${updatedBooking._id} updated in local state.`);
    };

    const cancelTourPackageBooking = (bookingId) => {
        if (window.confirm('Are you sure you want to cancel this tour package booking?')) {
            setTourPackageBookings(prev => 
                prev.filter(booking => booking.id !== bookingId)
            );
            const updated = tourPackageBookings.filter(b => b.id !== bookingId);
            localStorage.setItem('tourPackageBookings', JSON.stringify(updated));
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 py-12 px-4">
            <div className="container mx-auto max-w-4xl">
                <h1 className="text-4xl font-bold text-white mb-8">My Bookings</h1>

                {/* Tabs */}
                <div className="flex gap-4 mb-8 border-b border-white/10">
                    <button
                        onClick={() => setActiveTab('hotels')}
                        className={`px-6 py-3 font-semibold transition-all ${
                            activeTab === 'hotels'
                                ? 'text-blue-300 border-b-2 border-blue-400'
                                : 'text-gray-400 hover:text-gray-300'
                        }`}
                    >
                        Hotel Bookings ({bookings.length})
                    </button>
                    <button
                        onClick={() => setActiveTab('tours')}
                        className={`px-6 py-3 font-semibold transition-all ${
                            activeTab === 'tours'
                                ? 'text-blue-300 border-b-2 border-blue-400'
                                : 'text-gray-400 hover:text-gray-300'
                        }`}
                    >
                        Tour Packages ({tourPackageBookings.length})
                    </button>
                </div>

                {loading || authLoading ? (
                    <LoadingSpinner />
                ) : error ? (
                    <ErrorDisplay message={error} />
                ) : activeTab === 'hotels' ? (
                    <>
                        {bookings.length === 0 ? (
                            <div className="text-center p-8 bg-slate-800/50 backdrop-blur-md rounded-xl shadow-sm border border-white/10">
                                <CalendarIcon className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                                <h2 className="text-xl font-semibold text-white mb-2">No Hotel Bookings</h2>
                                <p className="text-gray-400">You haven't booked any hotels yet.</p>
                                <Link to="/" className="mt-6 inline-block bg-blue-600 text-white font-bold px-6 py-2 rounded-lg hover:bg-blue-700 transition shadow-sm hover:shadow-md">
                                    Explore Hotels
                                </Link>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <AnimatePresence>
                                    {bookings.map((booking) => (
                                        <BookingCard
                                            key={booking._id}
                                            booking={booking}
                                            onCancelSuccess={handleCancelSuccess}
                                            onConfirmSuccess={handleConfirmSuccess}
                                        />
                                    ))}
                                </AnimatePresence>
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        {tourPackageBookings.length === 0 ? (
                            <div className="text-center p-8 bg-slate-800/50 backdrop-blur-md rounded-xl shadow-sm border border-white/10">
                                <CalendarIcon className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                                <h2 className="text-xl font-semibold text-white mb-2">No Tour Package Bookings</h2>
                                <p className="text-gray-400">You haven't booked any tour packages yet.</p>
                                <Link to="/" className="mt-6 inline-block bg-blue-600 text-white font-bold px-6 py-2 rounded-lg hover:bg-blue-700 transition shadow-sm hover:shadow-md">
                                    Explore Tour Packages
                                </Link>
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <AnimatePresence>
                                    {tourPackageBookings.map((booking) => (
                                        <TourPackageBookingCard
                                            key={booking.id}
                                            booking={booking}
                                            onCancel={cancelTourPackageBooking}
                                        />
                                    ))}
                                </AnimatePresence>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default MyBookingsPage;