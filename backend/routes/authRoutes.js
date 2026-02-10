const express = require('express');
const { registerUser, loginUser, registerAdmin, loginAdmin, changePassword } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const User = require('../models/User');

const router = express.Router();

// Register user
router.post('/signup', registerUser);

// Login user
router.post('/login', loginUser);

// Admin registration
router.post('/admin/signup', registerAdmin);

// Admin login
router.post('/admin/login', loginAdmin);

// Get current user
router.get('/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }
    res.json({ user });
  } catch (err) {
    console.error('Fetch user error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Change password
router.put('/change-password', protect, changePassword);

// Test endpoint
router.get('/test', (req, res) => {
  res.json({ message: 'Auth routes are working!' });
});

module.exports = router;