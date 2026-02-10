const jwt = require('jsonwebtoken');
const User = require('../models/User');

const adminLogin = async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      return res.status(400).json({ msg: 'Please provide email and password' });
    }

    // Find admin user only
    const admin = await User.findOne({ email, isAdmin: true });
    if (!admin) {
      return res.status(401).json({ msg: 'Invalid admin credentials' });
    }

    // Check password
    const isMatch = await admin.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ msg: 'Invalid admin credentials' });
    }

    // Generate JWT token with admin claim
    const expiresIn = rememberMe ? '7d' : '1h';
    const token = jwt.sign(
      { id: admin._id, isAdmin: true },
      process.env.JWT_SECRET,
      { expiresIn }
    );

    // Store session if remember me is checked
    if (rememberMe) {
      admin.lastLoginAt = new Date();
      await admin.save();
    }

    res.json({
      success: true,
      user: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        isAdmin: admin.isAdmin
      },
      token,
      expiresIn
    });
  } catch (err) {
    console.error('Admin login error:', err.message);
    res.status(500).json({ msg: 'Server error during admin login' });
  }
};

const adminLogout = async (req, res) => {
  try {
    res.json({ success: true, msg: 'Logged out successfully' });
  } catch (err) {
    console.error('Admin logout error:', err);
    res.status(500).json({ msg: 'Server error during logout' });
  }
};

module.exports = { adminLogin, adminLogout };
