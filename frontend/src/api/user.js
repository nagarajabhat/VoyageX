// src/api/user.js
import API from "./api"; // Your configured Axios instance

/**
 * Fetches all saved places for the logged-in user (requires auth).
 * @param {string} token - The user's auth token.
 * @returns {Promise<Array>} A list of the user's saved place objects.
 */
export const getWishlist = async (token) => {
    try {
        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };
        const response = await API.get('/user/wishlist', config);
        return Array.isArray(response.data) ? response.data : [];
    } catch (error) {
        console.error('Get wishlist API error:', error.response?.data || error.message);
        throw new Error(error.response?.data?.message || 'Failed to fetch your wishlist');
    }
};

/**
 * Adds a place to the user's wishlist (requires auth).
 * @param {string} placeId - The _id of the place to add.
 * @param {string} token - The user's auth token.
 * @returns {Promise<Object>} Response containing the updated list of savedPlace IDs.
 */
export const addToWishlist = async (placeId, token) => {
    try {
        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };
        const body = { placeId };
        const response = await API.put('/user/wishlist/add', body, config);
        return response.data; // { message, savedPlaces: [...] }
    } catch (error) {
        console.error(`Add to wishlist API error for ${placeId}:`, error.response?.data || error.message);
        throw new Error(error.response?.data?.message || 'Failed to save place');
    }
};

/**
 * Removes a place from the user's wishlist (requires auth).
 * @param {string} placeId - The _id of the place to remove.
 * @param {string} token - The user's auth token.
 * @returns {Promise<Object>} Response containing the updated list of savedPlace IDs.
 */
export const removeFromWishlist = async (placeId, token) => {
    try {
        const config = {
            headers: { Authorization: `Bearer ${token}` }
        };
        const body = { placeId };
        const response = await API.put('/user/wishlist/remove', body, config);
        return response.data; // { message, savedPlaces: [...] }
    } catch (error) {
        console.error(`Remove from wishlist API error for ${placeId}:`, error.response?.data || error.message);
        throw new Error(error.response?.data?.message || 'Failed to remove place');
    }
};

// Export all API functions grouped together
const userApi = {
    getWishlist,
    addToWishlist,
    removeFromWishlist
};

export default userApi;