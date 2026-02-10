// src/pages/PlaceDetailPage.js
import React, { useState, useEffect, useReducer, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
    getPlaceById,
    getHotels,
    getTransportation,
    checkAvailability,
    createBooking,
    createPaymentIntent,
    getDirections // Import the new function
} from '../api/Places';
import { useAuth } from '../hooks/useAuth';
import Map from '../components/Map';
import ReviewsList from '../components/ReviewsList';
import {
    ShareIcon, StarIcon, ClockIcon, PhoneIcon, GlobeAltIcon,
    MapPinIcon, ArrowLeftIcon, BanknotesIcon, WifiIcon,
    BuildingLibraryIcon, SparklesIcon, ShoppingBagIcon, AcademicCapIcon,
    ExclamationTriangleIcon, TicketIcon, UsersIcon,
    HeartIcon as HeartIconOutline,
    MapIcon // Import MapIcon for the new button
} from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid'; // Solid heart
import { motion, AnimatePresence } from 'framer-motion';

// --- Helper Components ---
const InfoItem = ({ icon: Icon, text, link }) => (
    <div className="flex items-start text-gray-700 mb-2">
        <Icon className="h-5 w-5 mr-3 text-voyage-blue flex-shrink-0 mt-1" />
        {link ? (
            <a href={link} target="_blank" rel="noopener noreferrer" className="text-sm hover:underline break-words">{text}</a>
        ) : (
            <span className="text-sm break-words">{text}</span>
        )}
    </div>
);

const LoadingSpinner = ({ text = '' }) => (
    <div className="min-h-[150px] flex flex-col items-center justify-center text-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-voyage-blue mb-2"></div>
        {text && <p className="text-sm text-gray-500">{text}</p>}
    </div>
);

const ErrorDisplay = ({ message, isSmall = false }) => (
    <div className={`text-center p-6 ${isSmall ? 'bg-red-50/50' : 'bg-red-50'} rounded-lg ${isSmall ? '' : 'shadow-md max-w-md mx-auto min-h-[150px] flex flex-col justify-center'}`}>
        {!isSmall && (
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </div>
        )}
        <h2 className={`font-semibold ${isSmall ? 'text-md text-red-800' : 'text-xl text-red-700'} mb-1`}>
            {isSmall ? 'Failed to Load Section' : 'An Error Occurred'}
        </h2>
        <p className="text-gray-600 text-sm">{message || 'An unknown error occurred.'}</p>
    </div>
);


const EmptyHotels = () => (
    <div className="text-center p-6 bg-gray-50 rounded-lg">
        <svg className="w-12 h-12 mx-auto text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
        <h3 className="text-md font-semibold text-gray-700 mb-1">No Hotels Found</h3>
        <p className="text-gray-500 text-sm">We couldn't find nearby hotels at this time.</p>
    </div>
);

const EmptyTransportation = () => (
    <div className="text-center p-6 bg-gray-50 rounded-lg">
        <svg className="w-12 h-12 mx-auto text-gray-400 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
        <h3 className="text-md font-semibold text-gray-700 mb-1">No Transport Options</h3>
        <p className="text-gray-500 text-sm">Transport information is not available.</p>
    </div>
);

const OptimizedImage = ({ src, alt, className, categoryHint }) => {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);
    const categoryKeyword = categoryHint || alt?.split(' ')[0]?.toLowerCase() || 'landmark';
    // --- BUGFIX #1 ---
    // Corrected https-:// to https://
    const fallback = `https://source.unsplash.com/1200x600/?${encodeURIComponent(categoryKeyword)},travel,architecture`;
    // --- END BUGFIX ---
    const finalSrc = imageError ? fallback : (src || fallback);
    const handleImageLoad = () => setImageLoaded(true);
    const handleImageError = () => { setImageError(true); setImageLoaded(true); };
    return (
        <div className={`relative ${className}`}>
            <img src={finalSrc} alt={alt} className={`w-full h-full object-cover transition-opacity duration-700 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`} loading="eager" decoding="async" onLoad={handleImageLoad} onError={handleImageError} />
            {!imageLoaded && (
                <div className="absolute inset-0 bg-gradient-to-r from-gray-200 to-gray-300 animate-pulse flex items-center justify-center">
                    <div className="text-gray-400 text-center">
                        <svg className="w-16 h-16 mx-auto mb-2" fill="currentColor" viewBox="0 0 20 20"> <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /> </svg>
                        <p className="text-sm">Loading image...</p>
                    </div>
                </div>
            )}
        </div>
    );
};

const facilityIcons = {
    'Restrooms': UsersIcon, 'Parking': TicketIcon, 'Restaurant': BuildingLibraryIcon,
    'Cafe': BuildingLibraryIcon, 'Shopping': ShoppingBagIcon, 'Guided Tours': TicketIcon,
    'Information Center': AcademicCapIcon, 'Seating Areas': UsersIcon,
    'Walking Trails': SparklesIcon, 'Information': AcademicCapIcon,
    'Photography': SparklesIcon, 'Wifi': WifiIcon,
    'Default': ExclamationTriangleIcon
};
const getFacilityIcon = (facilityName) => facilityIcons[facilityName] || facilityIcons['Default'];
// --- End Helper Components ---

// --- Booking Widget (Unchanged) ---
const BookingWidget = ({ place }) => {
    const { user, token } = useAuth();
    const navigate = useNavigate();
    const [checkIn, setCheckIn] = useState('');
    const [checkOut, setCheckOut] = useState('');
    const [guests, setGuests] = useState(1);

    const [status, setStatus] = useState('idle');
    const [error, setError] = useState(null);
    const [availableRooms, setAvailableRooms] = useState([]);
    const [selectedRoomNumber, setSelectedRoomNumber] = useState('');
    const [selectedRoomDetails, setSelectedRoomDetails] = useState(null);

    const today = new Date().toISOString().split('T')[0];

    const resetAvailabilityState = () => {
        setStatus('idle');
        setError(null);
        setAvailableRooms([]);
        setSelectedRoomNumber('');
        setSelectedRoomDetails(null);
    };

    const handleInputChange = (setter) => (e) => {
        setter(e.target.value);
        resetAvailabilityState();
    };
    const handleDateChange = (e, type) => {
        const newDate = e.target.value;
        resetAvailabilityState();
        if (type === 'checkIn') {
            setCheckIn(newDate);
            if (checkOut && newDate >= checkOut) setCheckOut('');
        } else {
            setCheckOut(newDate);
        }
    };

    const handleAvailabilityCheck = async () => {
        if (!checkIn || !checkOut) {
            setError('Please select both check-in and check-out dates.');
            return;
        }
        setStatus('loading');
        resetAvailabilityState(); 

        try {
            const data = await checkAvailability(place._id || place.xid, checkIn, checkOut, guests);
            if (data.available && data.availableRooms && data.availableRooms.length > 0) {
                setAvailableRooms(data.availableRooms);
                setSelectedRoomNumber(data.availableRooms[0].roomNumber);
                setSelectedRoomDetails(data.availableRooms[0]);
                setStatus('available');
            } else {
                setStatus('unavailable');
                setError(data.message || 'No rooms available for the selected dates/guests.');
            }
        } catch (err) {
            setStatus('error');
            setError(err.message || 'Could not check availability. Please try again later.');
        }
    };

    const handleRoomSelectionChange = (e) => {
        const roomNum = e.target.value;
        setSelectedRoomNumber(roomNum);
        const details = availableRooms.find(r => r.roomNumber === roomNum);
        setSelectedRoomDetails(details);
    };

    const handleBooking = async () => {
        if (!user) {
            navigate('/login');
            return;
        }
        if (status !== 'available' || !selectedRoomNumber || !selectedRoomDetails) {
            setError('Please select an available room after checking availability.');
            return;
        }

        setStatus('booking');
        setError(null);

        try {
            const bookingData = {
                hotelId: place._id,
                checkInDate: checkIn,
                checkOutDate: checkOut,
                guests: parseInt(guests, 10),
                totalPrice: selectedRoomDetails.totalPrice,
                numberOfNights: selectedRoomDetails.numberOfNights,
                roomNumber: selectedRoomNumber
            };

            const bookingResponse = await createBooking(bookingData, token);
            const paymentIntent = await createPaymentIntent(
                Math.round(selectedRoomDetails.totalPrice * 100),
                bookingResponse.bookingId,
                token
            );
            console.log('Booking Created:', bookingResponse);
            console.log('Payment Intent (Simulation):', paymentIntent);
            setStatus('booked');
            setTimeout(() => {
                navigate('/my-bookings');
            }, 2000);

        } catch (err) {
            setStatus('error');
            setError(err.message || 'Booking failed. Please check details or try again.');
        }
    };

    return (
        <div className="bg-white p-6 rounded-2xl shadow-md border border-gray-100">
            <h3 className="text-xl md:text-2xl font-bold mb-4 text-gray-900">Book Your Stay</h3>
            <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label htmlFor="checkin" className="block text-xs font-medium text-gray-600 mb-1">Check-in</label>
                        <input type="date" id="checkin" value={checkIn} min={today} onChange={(e) => handleDateChange(e, 'checkIn')} className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                    </div>
                    <div>
                        <label htmlFor="checkout" className="block text-xs font-medium text-gray-600 mb-1">Check-out</label>
                        <input type="date" id="checkout" value={checkOut} min={checkIn || today} disabled={!checkIn} onChange={(e) => handleDateChange(e, 'checkOut')} className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500" />
                    </div>
                </div>
                <div>
                    <label htmlFor="guests" className="block text-xs font-medium text-gray-600 mb-1">Guests</label>
                    <select id="guests" value={guests} onChange={handleInputChange(setGuests)} className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500">
                        {[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>{n} Guest{n > 1 ? 's' : ''}</option>)}
                    </select>
                </div>
            </div>
            {status === 'available' && availableRooms.length > 0 && (
                <div className="mt-4">
                    <label htmlFor="room-select" className="block text-xs font-medium text-gray-600 mb-1">Select Available Room</label>
                    <select
                        id="room-select"
                        value={selectedRoomNumber}
                        onChange={handleRoomSelectionChange}
                        className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 bg-white"
                    >
                        {availableRooms.map(room => (
                            <option key={room.roomNumber} value={room.roomNumber}>
                                Room {room.roomNumber} ({room.roomType}) - ${room.pricePerNight.toFixed(2)}/night
                            </option>
                        ))}
                    </select>
                </div>
            )}
            <AnimatePresence>
                {error && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-200">
                        {error}
                    </motion.div>
                )}
                 {status === 'booked' && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-4 p-3 bg-green-50 text-green-700 text-sm rounded-lg border border-green-200">
                        Booking successful! Redirecting to your bookings...
                    </motion.div>
                )}
            </AnimatePresence>
            {status === 'available' && selectedRoomDetails && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 pt-4 border-t border-gray-100 space-y-2">
                    <div className="flex justify-between text-sm font-medium text-gray-800">
                        <span>Selected:</span>
                        <span>Room #{selectedRoomDetails.roomNumber} ({selectedRoomDetails.roomType}, Max {selectedRoomDetails.capacity})</span>
                    </div>
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-600">${selectedRoomDetails.pricePerNight.toFixed(2)} x {selectedRoomDetails.numberOfNights} nights</span>
                        <span className="text-gray-800">${(selectedRoomDetails.pricePerNight * selectedRoomDetails.numberOfNights).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold">
                        <span className="text-gray-900">Total Price</span>
                        <span className="text-voyage-blue">${selectedRoomDetails.totalPrice.toFixed(2)}</span>
                    </div>
                </motion.div>
            )}
            <div className="mt-6">
                {status === 'idle' || status === 'error' || status === 'unavailable' ? (
                    <button
                        onClick={handleAvailabilityCheck}
                        disabled={!checkIn || !checkOut || status === 'loading'}
                        className="w-full p-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {status === 'loading' ? 'Checking...' : 'Check Availability'}
                    </button>
                ) : (
                    <button
                        onClick={handleBooking}
                        disabled={status === 'booking' || status === 'booked' || !selectedRoomNumber}
                        className="w-full p-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {status === 'booking' ? 'Processing Booking...' : status === 'booked' ? 'Booked!' : 'Book Now'}
                    </button>
                )}
                {!user && (
                     <p className="text-center text-xs text-gray-500 mt-3">
                        <Link to="/login" className="text-blue-600 hover:underline">Log in</Link> to check availability and book your stay.
                    </p>
                )}
            </div>
        </div>
    );
};
// --- End Booking Widget ---


// --- Reducer Logic (Unchanged) ---
const initialState = {
    status: 'loading',
    place: null,
    error: null,
    hotels: { status: 'idle', data: [], error: null },
    transport: { status: 'idle', data: [], error: null }
};

const reducer = (state, action) => {
    switch (action.type) {
        case 'RESET_STATE':
             return initialState;
        case 'FETCH_PLACE_SUCCESS':
            return { ...state, status: 'success', place: action.payload };
        case 'FETCH_PLACE_ERROR':
            return { ...state, status: 'error', error: action.payload };
        case 'FETCH_NEARBY_INIT':
            return { ...state, hotels: { status: 'loading', error: null }, transport: { status: 'loading', error: null } };
        case 'FETCH_HOTELS_SUCCESS':
            return { ...state, hotels: { status: 'success', data: action.payload, error: null } };
        case 'FETCH_HOTELS_ERROR':
            return { ...state, hotels: { status: 'error', data: [], error: action.payload } };
        case 'FETCH_TRANSPORT_SUCCESS':
            return { ...state, transport: { status: 'success', data: action.payload, error: null } };
        case 'FETCH_TRANSPORT_ERROR':
            return { ...state, transport: { status: 'error', data: [], error: action.payload } };
        default:
            return state;
    }
};
// --- End Reducer Logic ---

// --- DetailWishlistButton Component (Unchanged) ---
const DetailWishlistButton = ({ placeId }) => {
    const { user, wishlist, toggleWishlist, loading: authLoading } = useAuth();
    const [isSaving, setIsSaving] = useState(false);

    // Don't show if not logged in or auth is still loading
    if (!user || authLoading) return null; 

    const isSaved = wishlist.has(placeId);
    const Icon = isSaved ? HeartIconSolid : HeartIconOutline;

    const handleClick = async () => {
        setIsSaving(true);
        await toggleWishlist(placeId);
        setIsSaving(false);
    };

    return (
        <button
            onClick={handleClick}
            disabled={isSaving}
            className={`p-2 md:p-3 rounded-full shadow-lg transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
                ${isSaved ? 'bg-red-100 text-red-500' : 'bg-white/80 text-gray-700 backdrop-blur-sm'}
            `}
            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
        >
            {isSaving ? (
                <div className="animate-spin rounded-full h-5 w-5 md:h-6 md:w-6 border-t-2 border-b-2 border-blue-600"></div>
            ) : (
                <Icon className="h-5 w-5 md:h-6 md:w-6" />
            )}
        </button>
    );
};


// --- Main Page Component ---
const PlaceDetailPage = () => {
    const { id: placeId } = useParams();
    const navigate = useNavigate();
    const [state, dispatch] = useReducer(reducer, initialState);
    const { status, place, error, hotels, transport } = state;
    const [activeTab, setActiveTab] = useState('Overview');
    
    // --- UPDATED STATE FOR DIRECTIONS ---
    const [directions, setDirections] = useState({
        status: 'idle', // 'idle', 'loading', 'success', 'error'
        data: null,
        error: null
    });
    // Add new state for the selected travel mode
    const [travelMode, setTravelMode] = useState('drive'); 
    // ---

    const tabs = ['Overview', 'Details', 'Reviews', 'Hotels Nearby', 'Transport'];

    // --- REFACTORED FETCH LOGIC (Unchanged) ---
    const refetchPlaceData = useCallback(async (isMountedRef) => {
        if (!placeId) {
            if (isMountedRef.current) { dispatch({ type: 'FETCH_PLACE_ERROR', payload: 'No place ID provided in URL.' }); }
            return;
        }
        try {
            const placeData = await getPlaceById(placeId);
            if (!isMountedRef.current) return; 
            
            dispatch({ type: 'FETCH_PLACE_SUCCESS', payload: placeData }); 

            const destinationQuery = placeData.destination || placeData.name;
            const coordinates = placeData.location?.coordinates ? { lng: placeData.location.coordinates[0], lat: placeData.location.coordinates[1] } : null;

            if (destinationQuery && coordinates) {
                fetchHotelsData(destinationQuery, coordinates, isMountedRef);
                fetchTransportationData(destinationQuery, coordinates, isMountedRef);
            } else {
                console.warn(`Skipping nearby fetch for ${placeId}: missing destination or coordinates.`);
                 if (isMountedRef.current) {
                     dispatch({ type: 'FETCH_HOTELS_SUCCESS', payload: [] });
                     dispatch({ type: 'FETCH_TRANSPORT_SUCCESS', payload: [] });
                 }
            }
        } catch (err) {
            console.error(`Fetch place error for ID ${placeId}:`, err);
            if (isMountedRef.current) { dispatch({ type: 'FETCH_PLACE_ERROR', payload: `Failed to load details: ${err.message}` }); }
        }
    }, [placeId]); 

    const fetchHotelsData = async (destination, coordinates, isMountedRef) => {
        try {
            const hotelsData = await getHotels(destination, coordinates);
            if (isMountedRef.current) { dispatch({ type: 'FETCH_HOTELS_SUCCESS', payload: hotelsData || [] }); }
        } catch (err) {
            console.error(`Hotels fetch error for ${destination}:`, err);
            if (isMountedRef.current) { dispatch({ type: 'FETCH_HOTELS_ERROR', payload: `Could not load nearby hotels: ${err.message}` }); }
        }
    };

    const fetchTransportationData = async (destination, coordinates, isMountedRef) => {
        try {
            const transportData = await getTransportation(destination, coordinates);
            if (isMountedRef.current) { dispatch({ type: 'FETCH_TRANSPORT_SUCCESS', payload: transportData || [] }); }
        } catch (err) {
            console.error(`Transport fetch error for ${destination}:`, err);
            if (isMountedRef.current) { dispatch({ type: 'FETCH_TRANSPORT_ERROR', payload: `Could not load transport options: ${err.message}` }); }
        }
    };

    useEffect(() => {
        const isMountedRef = { current: true }; 
        dispatch({ type: 'RESET_STATE' }); 
        dispatch({ type: 'FETCH_NEARBY_INIT' });
        
        refetchPlaceData(isMountedRef); 
        
        return () => { isMountedRef.current = false; };
    }, [placeId, refetchPlaceData]);
    // --- END REFACTORED FETCH LOGIC ---
    
    // --- UPDATED FUNCTION TO GET DIRECTIONS ---
    const handleGetDirections = () => {
        if (!place?.location?.coordinates) {
            setDirections({ status: 'error', data: null, error: 'Destination coordinates are not available.' });
            return;
        }

        setDirections({ status: 'loading', data: null, error: null });

        if (!navigator.geolocation) {
            setDirections({ status: 'error', data: null, error: 'Geolocation is not supported by your browser.' });
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const startLat = position.coords.latitude;
                const startLng = position.coords.longitude;
                const endLng = place.location.coordinates[0];
                const endLat = place.location.coordinates[1];

                try {
                    // Pass the selected travelMode to the API function
                    const routeData = await getDirections({ startLat, startLng, endLat, endLng, mode: travelMode });
                    setDirections({ status: 'success', data: routeData, error: null });
                } catch (err) {
                    setDirections({ status: 'error', data: null, error: err.message || 'Failed to fetch route.' });
                }
            },
            (error) => {
                let errorMsg = 'Failed to get current location.';
                if (error.code === 1) errorMsg = 'Please allow location access to get directions.';
                setDirections({ status: 'error', data: null, error: errorMsg });
            }
        );
    };
    // --- END UPDATED FUNCTION ---

    // --- Event handler for the mode selector ---
    const handleModeChange = (e) => {
        setTravelMode(e.target.value);
        // Reset directions if mode is changed
        setDirections({ status: 'idle', data: null, error: null });
    };

    const InfoRow = ({ label, value }) => (
        <div className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0">
            <span className="font-medium text-gray-600 text-sm">{label}:</span>
            <span className="text-gray-800 text-sm text-right">{value || '-'}</span>
        </div>
    );
    const generateFallbackDescription = (place) => {
        const type = place?.details?.placeType || 'attraction';
        const name = place?.name || 'This place';
        const destination = place?.destination || 'the area';
        const contexts = {
            religious: `${name} is a significant place of worship located in ${destination}, often reflecting local spiritual traditions and architectural styles.`,
            museum: `The ${name} museum in ${destination} offers visitors a chance to explore diverse exhibits related to art, history, or science, providing insight into the region's culture.`,
            historical: `${name} stands as a historical landmark in ${destination}, preserving stories and architectural elements from past eras.`,
            park: `${name}, a park in ${destination}, provides a relaxing green space for recreation, nature walks, and community gatherings.`,
            beach: `${name} beach near ${destination} features sandy shores and access to water, ideal for relaxation and water activities.`,
            natural: `${name} is a natural attraction near ${destination}, known for its scenic beauty, geological features, or unique ecosystem.`,
            landmark: `${name} is a well-known landmark in ${destination}, often recognized for its unique characteristics or local importance.`,
            shopping: `${name} in ${destination} serves as a hub for shopping, offering a variety of retail stores and services.`,
            dining: `${name} provides dining options in ${destination}, potentially featuring local cuisine or specific types of food.`,
            hotel: `${name} offers accommodation for visitors in ${destination}.`
        };
        return contexts[type] || `${name} is a popular destination in ${destination}, offering unique experiences for visitors.`;
    };
    const getPlaceTypeIcon = (placeType) => {
        const icons = { 'religious': '🛕', 'museum': '🏛️', 'historical': '🏰', 'park': '🌳', 'beach': '🏖️', 'shopping': '🛍️', 'dining': '🍽️', 'landmark': '📍', 'hotel': '🏨', 'accommodation': '🏨' };
        return icons[placeType] || '📍';
    };

    // --- Main Render Logic ---
    if (status === 'loading') return <LoadingSpinner text="Loading place details..." />;
    if (status === 'error') return <ErrorDisplay message={error || 'Could not load place details.'} />;
    if (!place) return <div className="text-center p-10 text-gray-600">Place data could not be loaded. Please try again or navigate back.</div>;

    const center = place.location?.coordinates ? [place.location.coordinates[1], place.location.coordinates[0]] : null;
    const coordinatesAvailable = place.details?.coordinates?.latitude && place.details?.coordinates?.longitude;
    const isHotel = place.category === 'hotel' || place.tags?.includes('hotel') || place.tags?.includes('accommodation.hotel');
    
    // Use the new route coordinates if available, otherwise use null
    const routeCoordinates = directions.status === 'success' ? directions.data.routeCoordinates : null;

    return (
        <motion.div className="min-h-screen bg-gray-50" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="container mx-auto px-4 py-8 max-w-7xl">
                {/* --- Header Section --- */}
                <div className="mb-6">
                     <button onClick={() => navigate(-1)} className="flex items-center text-voyage-blue hover:text-voyage-dark mb-4 group text-sm font-medium">
                        <ArrowLeftIcon className="h-4 w-4 mr-1 transition-transform group-hover:-translate-x-1" /> Back
                     </button>
                    <div className="relative h-64 md:h-96 rounded-2xl shadow-lg overflow-hidden group">
                        <OptimizedImage src={place.imageUrl} alt={place.name} className="w-full h-full" categoryHint={place.category || place.details?.placeType} />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
                        <div className="absolute bottom-0 left-0 p-4 md:p-8 text-white z-10">
                            <h1 className="text-3xl md:text-5xl font-extrabold drop-shadow-lg mb-1 md:mb-0">{place.name}</h1>
                            <div className="flex items-center mt-1 md:mt-2">
                                <div className="flex"> {[...Array(5)].map((_, i) => (<StarIcon key={i} className={`h-5 w-5 md:h-6 md:w-6 ${i < Math.round(place.rating || 0) ? 'text-yellow-400' : 'text-gray-400'}`} />))} </div>
                                <span className="ml-2 text-sm md:text-lg text-white drop-shadow-md">{place.rating?.toFixed(1) || 'N/A'} ({place.reviews || 0} reviews)</span>
                            </div>
                        </div>
                        <div className="absolute top-3 right-3 md:top-4 md:right-4 flex space-x-2 z-10">
                            <DetailWishlistButton placeId={place._id} />
                            <button className="p-2 md:p-3 bg-white/80 backdrop-blur-sm rounded-full shadow-lg transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500" aria-label="Share place">
                                <ShareIcon className="h-5 w-5 md:h-6 md:w-6 text-gray-700" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* --- Main Content Grid --- */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
                    {/* Left Column (Tabs Content) */}
                    <div className="lg:col-span-2">
                        <div className="bg-white p-6 md:p-8 rounded-2xl shadow-md">
                             {/* Tabs Navigation */}
                            <div className="border-b border-gray-200 mb-6">
                                <nav className="-mb-px flex space-x-6 md:space-x-8 overflow-x-auto">
                                    {tabs.map((tab) => (
                                        <button
                                            key={tab}
                                            onClick={() => setActiveTab(tab)}
                                            className={`pb-3 px-1 border-b-2 font-medium text-base md:text-lg whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-voyage-blue focus:ring-opacity-50 ${activeTab === tab ? 'border-voyage-blue text-voyage-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                                        >
                                            {tab === 'Reviews' ? `Reviews (${place.reviews || 0})` : tab}
                                        </button>
                                    ))}
                                </nav>
                            </div>

                            {/* Tab Content Area */}
                            <AnimatePresence mode="wait">
                                <motion.div key={activeTab} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.2 }} className="min-h-[300px]">
                                    {/* Overview Tab Content */}
                                    {activeTab === 'Overview' && (
                                        <article className="prose prose-sm md:prose-base max-w-none text-gray-700">
                                            <h3 className="text-xl md:text-2xl font-semibold mb-3 text-gray-900">About {place.name}</h3>
                                            <p className="leading-relaxed mb-4">{place.detailedDescription || place.description || generateFallbackDescription(place)}</p>
                                            {place.wikipediaUrl && (<div className="mt-4 text-xs md:text-sm"><a href={place.wikipediaUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Learn more on Wikipedia</a></div>)}
                                        </article>
                                    )}

                                    {/* Details Tab Content */}
                                    {activeTab === 'Details' && (
                                        <div className="space-y-4 md:space-y-6">
                                            <h3 className="text-xl md:text-2xl font-semibold mb-3 text-gray-900">Details</h3>
                                            <div className="grid md:grid-cols-2 gap-4 md:gap-6">
                                                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                                                    <h4 className="font-semibold mb-2 text-gray-800">Information</h4>
                                                    <InfoRow label="Type" value={place.details?.placeType ? `${getPlaceTypeIcon(place.details.placeType)} ${place.details.placeType.charAt(0).toUpperCase() + place.details.placeType.slice(1)}` : 'Attraction'} />
                                                    <InfoRow label="Category" value={place.category ? place.category.charAt(0).toUpperCase() + place.category.slice(1) : 'General'} />
                                                    <InfoRow label="Price" value={place.details?.priceRange || 'Varies'} />
                                                    <InfoRow label="Est. Duration" value={place.details?.duration || '1-2 hours'} />
                                                    <InfoRow label="Best Time" value={place.details?.bestTimeToVisit?.join(', ') || 'Morning'} />
                                                </div>
                                                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                                                    <h4 className="font-semibold mb-2 text-gray-800">Facilities</h4>
                                                    {(place.details?.facilities && Object.keys(place.details.facilities).length > 0) ? (
                                                        <div className="space-y-2">
                                                            {Object.entries(place.details.facilities).map(([facility, status]) => {
                                                                const Icon = getFacilityIcon(facility);
                                                                return (
                                                                    <div key={facility} className="flex items-center justify-between text-sm">
                                                                        <span className="flex items-center text-gray-700"><Icon className="h-4 w-4 mr-2 text-gray-500 flex-shrink-0" />{facility}</span>
                                                                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${status === 'Available' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>{status}</span>
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    ) : (<p className="text-sm text-gray-500 italic">No facility information available.</p>)}
                                                </div>
                                            </div>
                                            {place.tags && place.tags.length > 0 && (
                                                <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
                                                    <h4 className="font-semibold mb-2 text-gray-800">Tags</h4>
                                                    <div className="flex flex-wrap gap-2">{place.tags.slice(0, 10).map((tag, index) => (<span key={index} className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded-full text-xs font-medium capitalize"> {tag.replace(/[._]/g, ' ')} </span>))}</div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {/* --- REVIEWS TAB CONTENT --- */}
                                    {activeTab === 'Reviews' && (
                                        <div>
                                            <ReviewsList
                                                placeId={place._id}
                                                onReviewChange={() => refetchPlaceData({ current: true })}
                                            />
                                        </div>
                                    )}

                                    {/* Hotels Nearby Tab Content */}
                                    {activeTab === 'Hotels Nearby' && (
                                        <div>
                                            <h3 className="text-xl md:text-2xl font-semibold mb-3 text-gray-900">Hotels Nearby</h3>
                                            {hotels.status === 'loading' ? <LoadingSpinner text="Loading nearby hotels..."/>
                                                : hotels.status === 'error' ? <ErrorDisplay message={hotels.error || 'Failed to load hotels.'} isSmall={true} />
                                                    : hotels.data.length > 0 ? (
                                                        <div className="space-y-4">
                                                            {hotels.data.map(hotel => (
                                                                <Link
                                                                    to={`/place/${hotel._id || hotel.xid}`}
                                                                    key={hotel._id || hotel.xid}
                                                                    className="block p-4 border border-gray-200 rounded-lg hover:shadow-md hover:border-blue-300 transition-all duration-200 group"
                                                                >
                                                                    <div className="flex justify-between items-center">
                                                                        <div>
                                                                            <h4 className="font-semibold text-base md:text-lg text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">{hotel.name}</h4>
                                                                            <p className="text-xs md:text-sm text-gray-500 mb-2">{hotel.address || 'Address not available'}</p>
                                                                            <div className="flex items-center text-xs md:text-sm">
                                                                                <StarIcon className="h-4 w-4 text-yellow-500 mr-1" />
                                                                                <span className="font-medium">{hotel.rating?.toFixed(1) || 'N/A'}</span>
                                                                                <span className="text-gray-500 ml-2">({hotel.reviews || 0} reviews)</span>
                                                                            </div>
                                                                        </div>
                                                                        <div className="ml-4 flex-shrink-0">
                                                                            <span className="px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                                                                View Details
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </Link>
                                                            ))}
                                                        </div>
                                                    ) : <EmptyHotels />
                                            }
                                        </div>
                                    )}

                                    {/* Transport Tab Content */}
                                    {activeTab === 'Transport' && (
                                        <div>
                                            <h3 className="text-xl md:text-2xl font-semibold mb-3 text-gray-900">Transport Options</h3>
                                            {transport.status === 'loading' ? <LoadingSpinner text="Loading transport options..."/>
                                                : transport.status === 'error' ? <ErrorDisplay message={transport.error || 'Failed to load transport.'} isSmall={true} />
                                                    : transport.data.length > 0 ? (
                                                        <div className="space-y-4">
                                                            {transport.data.map(item => (
                                                                <div key={item._id || item.xid} className="p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow duration-200">
                                                                    <h4 className="font-semibold text-base md:text-lg text-gray-900 mb-1">{item.name}</h4>
                                                                    <p className="text-xs md:text-sm text-gray-500 mb-2">{item.address || 'Address not available'}</p>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs font-semibold rounded-full capitalize">
                                                                            {item.category || item.tags?.[0]?.split('.')[0] || 'Transport'}
                                                                        </span>
                                                                        {item.phone && <span className="text-xs md:text-sm text-gray-600 flex items-center"><PhoneIcon className="h-3 w-3 mr-1" /> {item.phone}</span>}
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : <EmptyTransportation />
                                            }
                                        </div>
                                    )}
                                </motion.div>
                            </AnimatePresence>
                        </div>
                    </div>

                    {/* --- Right Column (Sidebar) --- */}
                    <div className="space-y-6 md:space-y-8">
                        {/* Quick Info Box */}
                        <div className="bg-white p-6 rounded-2xl shadow-md">
                            <h3 className="text-xl md:text-2xl font-bold mb-4 text-gray-900">Quick Info</h3>
                            <div className="space-y-3">
                                {coordinatesAvailable ? ( <InfoItem icon={MapPinIcon} text={place.address || 'View on Map'} link={`https-://maps.google.com/?q=${place.details.coordinates.latitude},${place.details.coordinates.longitude}`} /> ) : ( <InfoItem icon={MapPinIcon} text={place.address || 'Address not available'} /> )}
                                {place.openingHours && place.openingHours !== 'Not available' && ( <div className="flex items-start text-gray-700 mb-2"> <ClockIcon className="h-5 w-5 mr-3 text-voyage-blue flex-shrink-0 mt-1" /> <pre className="text-sm font-sans whitespace-pre-wrap break-words">{place.openingHours}</pre> </div> )}
                                {place.phone && <InfoItem icon={PhoneIcon} text={place.phone} />}
                                {place.website && <InfoItem icon={GlobeAltIcon} text="Visit Website" link={place.website} />}
                                {place.details?.priceRange && place.details.priceRange !== 'Varies' && <InfoItem icon={BanknotesIcon} text={`Price: ${place.details.priceRange}`} />}
                            </div>
                            
                            {/* --- UPDATED DIRECTIONS --- */}
                            {center && (
                                <div className="mt-4 pt-4 border-t border-gray-100">
                                    {/* New Mode Selector */}
                                    <div className="mb-3">
                                        <label htmlFor="travel-mode" className="block text-xs font-medium text-gray-600 mb-1">Travel Mode</label>
                                        <select
                                            id="travel-mode"
                                            value={travelMode}
                                            onChange={handleModeChange}
                                            className="w-full p-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                                        >
                                            <option value="drive">Driving</option>
                                            <option value="walk">Walking</option>
                                            <option value="bicycle">Bicycling</option>
                                            <option value="transit">Public Transit</option>
                                        </select>
                                    </div>
                                    
                                    <button
                                        onClick={handleGetDirections}
                                        disabled={directions.status === 'loading'}
                                        className="w-full flex items-center justify-center p-2 bg-blue-100 text-blue-700 font-semibold rounded-lg hover:bg-blue-200 transition disabled:opacity-50"
                                    >
                                        {directions.status === 'loading' ? (
                                            <>
                                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                Locating...
                                            </>
                                        ) : (
                                            <>
                                                <MapIcon className="h-5 w-5 mr-2" />
                                                Get Directions
                                            </>
                                        )}
                                    </button>
                                    <AnimatePresence>
                                        {directions.status === 'error' && (
                                            <motion.p
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="mt-2 text-xs text-red-600"
                                            >
                                                {directions.error}
                                            </motion.p>
                                        )}
                                        {directions.status === 'success' && directions.data && (
                                            <motion.div
                                                initial={{ opacity: 0, height: 0 }}
                                                animate={{ opacity: 1, height: 'auto' }}
                                                exit={{ opacity: 0, height: 0 }}
                                                className="mt-3 text-sm text-gray-700"
                                            >
                                                <InfoRow label="Distance" value={`${directions.data.distance} km`} />
                                                <InfoRow label="Est. Time" value={`${directions.data.time} minutes`} />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            )}
                            {/* --- END UPDATED DIRECTIONS --- */}
                            
                        </div>

                        {/* BookingWidget (Rendered only if the place is a hotel) */}
                        {isHotel && (
                            <BookingWidget place={place} />
                        )}

                        {/* Location Map Box (Rendered if coordinates exist) */}
                        {center && (
                            <div className="bg-white rounded-2xl shadow-md overflow-hidden">
                                <div className="p-6 border-b border-gray-100">
                                    <h3 className="text-xl md:text-2xl font-bold text-gray-900">Location</h3>
                                </div>
                                <div className="h-64 md:h-80 w-full">
                                    <Map
                                        center={center}
                                        zoom={14}
                                        markerPosition={center}
                                        placeName={place.name}
                                        routeCoordinates={routeCoordinates}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default PlaceDetailPage;