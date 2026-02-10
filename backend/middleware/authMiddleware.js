const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  // --- ✨ CRITICAL FIX ---
  // Allow OPTIONS requests to pass through for CORS preflight.
  // The browser sends this before a POST or PUT request.
  if (req.method === 'OPTIONS') {
    return next();
  }
  // --- End Fix ---

  let token;
  console.log('[Auth Middleware] Checking for token...');

  // Check for token in 'x-auth-token' or 'Authorization: Bearer'
  if (req.headers['x-auth-token']) {
    token = req.headers['x-auth-token'];
    console.log('[Auth Middleware] Token found in x-auth-token.');
  } else if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
    console.log('[Auth Middleware] Token found in Authorization header.');
  }

  if (!token) {
    console.log('[Auth Middleware] No token found.');
    return res.status(401).json({ msg: 'Not authorized, no token provided' });
  }

  try {
    console.log('[Auth Middleware] Verifying token...');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    console.log('[Auth Middleware] Token decoded:', decoded);

    // --- Potential Issue Area ---
    req.user = await User.findById(decoded.id).select('-password');
    // --- End Potential Issue Area ---

    if (!req.user) {
      console.log(`[Auth Middleware] User not found for ID: ${decoded.id}`);
      return res.status(401).json({ msg: 'User not found' });
    }

    // --- SUCCESS LOG ---
    console.log(`[Auth Middleware] User ${req.user.id} authenticated successfully.`);
    // --- END SUCCESS LOG ---

    next(); // Proceed to the next middleware/controller

  } catch (err) {
    console.error('[Auth Middleware] Token verification failed:', err.message);
    // Distinguish between different JWT errors
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ msg: 'Not authorized, token invalid' });
    } else if (err.name === 'TokenExpiredError') {
       return res.status(401).json({ msg: 'Not authorized, token expired' });
    } else {
       return res.status(401).json({ msg: 'Not authorized, token error' });
    }
  }
};

module.exports = { protect };