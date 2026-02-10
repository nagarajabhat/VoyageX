// src/context/AuthContext.js
import React, { createContext, useState, useEffect, useCallback } from 'react';
import API from '../api/api'; 
import { addToWishlist, removeFromWishlist } from '../api/user';

export const AuthContext = createContext();

const getInitialUser = () => {
  try {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  } catch (e) {
    console.error("Failed to parse user from localStorage", e);
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(getInitialUser());
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // --- ✨ THE FIX (ITEM 1) ---
  // Initialize the wishlist Set from the user object in localStorage.
  // This makes the UI "optimistic" and instantly shows saved hearts on page load.
  const [wishlist, setWishlist] = useState(new Set(getInitialUser()?.savedPlaces || []));

  // This useEffect runs ONCE when the app loads
  useEffect(() => {
    const restoreSession = async (tokenToRestore) => {
      try {
        API.defaults.headers.common['Authorization'] = `Bearer ${tokenToRestore}`;
        const response = await API.get('/profile'); 
        const verifiedUser = response.data.user;

        setUser(verifiedUser);
        setToken(tokenToRestore); 
        localStorage.setItem('user', JSON.stringify(verifiedUser));
        
        // --- POPULATE/RE-SYNC WISHLIST ON LOAD ---
        // This ensures the wishlist is accurate after verifying the token.
        if (verifiedUser.savedPlaces) {
          setWishlist(new Set(verifiedUser.savedPlaces));
        }
        // ---

      } catch (err) {
        console.error('Auth restoration error (token likely expired):', err);
        setUser(null);
        setToken(null); 
        setWishlist(new Set()); // Clear wishlist on error
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        delete API.defaults.headers.common['Authorization'];
        setError('Could not restore session.');
      } finally {
        setLoading(false);
      }
    };
    
    const tokenFromStorage = localStorage.getItem('token');
    
    if (tokenFromStorage) {
      restoreSession(tokenFromStorage);
    } else {
      setLoading(false); 
      if (user) {
        setUser(null);
      }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Runs once on app load

  // --- LOGIN FUNCTION (MODIFIED) ---
  const login = useCallback(async (userData, tokenData) => {
    setLoading(true);
    setError(null);
    try {
      API.defaults.headers.common['Authorization'] = `Bearer ${tokenData}`;
      setUser(userData);
      setToken(tokenData); 
      // --- POPULATE WISHLIST ON LOGIN ---
      if (userData.savedPlaces) {
        setWishlist(new Set(userData.savedPlaces));
      }
      // ---
      localStorage.setItem('token', tokenData);
      localStorage.setItem('user', JSON.stringify(userData));
    } catch (err) {
      setError(err.message || 'Login failed');
      console.error('Login context error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  // --- LOGOUT FUNCTION (MODIFIED) ---
  const logout = useCallback(() => {
    setUser(null);
    setToken(null); 
    setError(null);
    setWishlist(new Set()); // --- CLEAR WISHLIST ON LOGOUT ---
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    delete API.defaults.headers.common['Authorization'];
  }, []);

  // --- WISHLIST TOGGLE FUNCTION ---
  const toggleWishlist = useCallback(async (placeId) => {
    if (!token || !user) {
        console.error("Must be logged in to modify wishlist.");
        return; // Or navigate to login
    }

    const isSaved = wishlist.has(placeId);
    let apiCall;
    
    if (isSaved) {
        // Optimistically remove from state
        setWishlist(prevWishlist => {
            const newWishlist = new Set(prevWishlist);
            newWishlist.delete(placeId);
            return newWishlist;
        });
        apiCall = removeFromWishlist(placeId, token);
    } else {
        // Optimistically add to state
        setWishlist(prevWishlist => {
            const newWishlist = new Set(prevWishlist);
            newWishlist.add(placeId);
            return newWishlist;
        });
        apiCall = addToWishlist(placeId, token);
    }

    try {
        // Make the API call
        const response = await apiCall;
        // Re-sync state with the server's response
        setWishlist(new Set(response.savedPlaces));
        
        // Also update the user object in AuthContext and localStorage
        // We MUST use the 'user' from the state, not a stale closure
        setUser(currentUser => {
            const updatedUser = { ...currentUser, savedPlaces: response.savedPlaces };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            return updatedUser;
        });
        
    } catch (err) {
        console.error("Failed to toggle wishlist:", err);
        // If API call failed, revert the optimistic update
        setWishlist(prevWishlist => {
            const newWishlist = new Set(prevWishlist);
            if (isSaved) {
                newWishlist.add(placeId); // Add it back
            } else {
                newWishlist.delete(placeId); // Remove it
            }
            return newWishlist;
        });
    }
  }, [token, user, wishlist]); // 'user' is needed to create the updatedUser

  const clearError = () => {
    setError(null);
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      token,
      login, 
      logout, 
      loading,
      error,
      clearError,
      wishlist,
      toggleWishlist
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;