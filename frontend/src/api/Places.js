// src/api/Places.js
import API from "./api"; // Your configured Axios instance

/**
 * Search for places.
 */
export const searchPlaces = async (query, signal, options = {}) => {
  try {
    const params = { query: query.trim(), ...options };
    const response = await API.get('/places/search', { params, signal, timeout: 30000 });
    return response.data;
  } catch (error) {
    if (error.name === 'CanceledError') {
      console.log('Search request canceled.');
    } else {
      console.error('Search API error:', error.response?.data || error.message);
    }
    throw error;
  }
};

/**
 * Get place details by ID (_id or xid).
 */
export const getPlaceById = async (id) => {
  try {
    const response = await API.get(`/places/${id}`, { timeout: 10000 });
    return response.data;
  } catch (error) {
    console.error('Get place API error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to fetch place details');
  }
};

/**
 * Get nearby hotels (Places with category 'hotel').
 */
export const getHotels = async (destination, coordinates = null) => {
  try {
    const params = {
      destination: destination.trim(),
      ...(coordinates && { lat: coordinates.lat, lng: coordinates.lng }),
    };
    const response = await API.get('/places/hotels', { params, timeout: 10000 });
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('Get hotels API error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to fetch nearby hotels');
  }
};

/**
 * Get nearby transportation (Places with transport categories).
 */
export const getTransportation = async (destination, coordinates = null) => {
  try {
    const params = {
      destination: destination.trim(),
      ...(coordinates && { lat: coordinates.lat, lng: coordinates.lng }),
    };
    const response = await API.get('/places/transportation', { params, timeout: 10000 });
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('Get transportation API error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to fetch transport options');
  }
};

/**
 * Get search suggestions based on query prefix.
 */
export const getSearchSuggestions = async (query) => {
  if (!query || query.trim().length < 2) return [];
  try {
    const response = await API.get('/places/suggestions', { params: { query: query.trim() }, timeout: 5000 });
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('Get suggestions API error:', error.response?.data || error.message);
    return [];
  }
};

/**
 * Get featured destinations (aggregated from Places).
 */
export const getFeaturedDestinations = async () => {
  try {
    const response = await API.get('/places/featured', { timeout: 10000 });
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('Get featured destinations API error:', error);
    throw new Error(error.response?.data?.message || 'Failed to fetch featured destinations');
  }
};

/**
 * Get popular places based on rating/popularity.
 */
export const getPopularPlaces = async (limit = 12) => {
  try {
    const response = await API.get('/places/popular', { params: { limit }, timeout: 10000 });
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('Get popular places API error:', error);
    throw new Error(error.response?.data?.message || 'Failed to fetch popular places');
  }
};

/**
 * Gets route data from the backend.
 * @param {object} coords - { startLat, startLng, endLat, endLng, mode }
 * @returns {Promise<Object>} The route data (distance, time, routeCoordinates).
 */
export const getDirections = async ({ startLat, startLng, endLat, endLng, mode }) => {
  try {
    // Add mode to the params
    const params = { startLat, startLng, endLat, endLng, mode };
    const response = await API.get('/directions', { params, timeout: 15000 });
    return response.data;
  } catch (error) {
    console.error('Get directions API error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to fetch directions');
  }
};


// --- Booking API Functions ---

/**
 * Checks availability for a specific hotel (place), including guest count.
 */
export const checkAvailability = async (placeId, startDate, endDate, guests) => {
  try {
    const params = { startDate, endDate, guests };
    const response = await API.get(`/places/${placeId}/availability`, { params, timeout: 10000 });
    return response.data;
  } catch (error) {
    console.error('Check availability API error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to check availability');
  }
};

/**
 * Creates a new booking (requires auth). Includes the specific roomNumber.
 */
export const createBooking = async (bookingData, token) => {
  try {
    const config = {
      headers: { Authorization: `Bearer ${token}` }
    };
    const response = await API.post('/bookings', bookingData, config);
    return response.data;
  } catch (error) {
    console.error('Create booking API error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to create booking');
  }
};

/**
 * Creates a payment intent for a booking (requires auth). Simulation for now.
 */
export const createPaymentIntent = async (amountInCents, bookingId, token) => {
  try {
    const config = {
      headers: { Authorization: `Bearer ${token}` }
    };
    const body = { amount: amountInCents, bookingId };
    const response = await API.post('/bookings/create-payment-intent', body, config);
    return response.data;
  } catch (error) {
    console.error('Create payment intent API error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to create payment intent');
  }
};

/**
 * Fetches all bookings for the logged-in user (requires auth).
 */
export const getUserBookings = async (token) => {
  try {
    const config = {
      headers: { Authorization: `Bearer ${token}` }
    };
    const response = await API.get('/bookings/my-bookings', config);
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error('Get user bookings API error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to fetch your bookings');
  }
};

/**
 * Cancels a specific booking (requires auth).
 */
export const cancelBooking = async (bookingId, token) => {
  try {
    const config = {
      headers: { Authorization: `Bearer ${token}` }
    };
    const response = await API.put(`/bookings/${bookingId}/cancel`, {}, config);
    return response.data;
  } catch (error) {
    console.error(`Cancel booking API error for ${bookingId}:`, error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to cancel booking');
  }
};

/**
 * Confirms a booking's payment (requires auth).
 */
export const confirmBookingPayment = async (bookingId, token) => {
  try {
    const config = {
      headers: { Authorization: `Bearer ${token}` }
    };
    // Send an empty object {} as the body, as required by PUT
    const response = await API.put(`/bookings/${bookingId}/confirm`, {}, config);
    return response.data; // { message, booking: updatedBooking }
  } catch (error) {
    console.error(`Confirm payment API error for ${bookingId}:`, error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to confirm payment');
  }
};
// --- END NEW FUNCTION ---

// --- REVIEW API FUNCTIONS ---

/**
 * Gets all reviews for a specific place.
 */
export const getReviewsForPlace = async (placeId) => {
  try {
    const response = await API.get(`/reviews/place/${placeId}`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    console.error(`Get reviews API error for ${placeId}:`, error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to fetch reviews');
  }
};

/**
 * Creates a new review with image uploads (requires auth).
 */
export const createReview = async (placeId, formData, token) => {
  try {
    const response = await API.post(`/reviews/place/${placeId}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  } catch (error) {
    console.error('Create review API error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to submit review');
  }
};

/**
 * Updates an existing review (text and rating only).
 * @param {string} reviewId - The _id of the review to update.
 * @param {object} reviewData - An object containing { text, rating }.
 * @param {string} token - The user's auth token.
 * @returns {Promise<Object>} The updated review object.
 */
export const updateReview = async (reviewId, reviewData, token) => {
  try {
    const response = await API.put(`/reviews/${reviewId}`, reviewData, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data; // The updated review
  } catch (error) {
    console.error(`Update review API error for ${reviewId}:`, error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to update review');
  }
};

/**
 * Deletes a specific review (requires auth).
 */
export const deleteReview = async (reviewId, token) => {
  try {
    const response = await API.delete(`/reviews/${reviewId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
  } catch (error) {
    console.error(`Delete review API error for ${reviewId}:`, error.response?.data || error.message);
    throw new Error(error.response?.data?.message || 'Failed to delete review');
  }
};
// --- End Review Functions ---


// Export all API functions grouped together
const placesApi = {
  searchPlaces,
  getPlaceById,
  getHotels,
  getTransportation,
  getSearchSuggestions,
  getFeaturedDestinations,
  getPopularPlaces,
  getDirections,
  // Booking functions
  checkAvailability,
  createBooking,
  createPaymentIntent,
  getUserBookings: getUserBookings,
  cancelBooking,
  confirmBookingPayment,
  // Review functions
  getReviewsForPlace,
  createReview,
  updateReview,
  deleteReview
};

export default placesApi;