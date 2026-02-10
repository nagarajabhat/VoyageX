const express = require('express');
const { adminLogin, adminLogout } = require('../controllers/adminController');
const { adminProtect } = require('../middleware/adminMiddleware');
const User = require('../models/User');

const router = express.Router();

// Admin login - backend admin panel
router.post('/login', adminLogin);

// Admin logout
router.post('/logout', adminLogout);

// Get admin dashboard stats
router.get('/stats', adminProtect, async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ isAdmin: false });
    const totalAdmins = await User.countDocuments({ isAdmin: true });
    
    res.json({
      totalUsers,
      totalAdmins,
      timestamp: new Date()
    });
  } catch (err) {
    console.error('Stats error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Get all users (admin only)
router.get('/users', adminProtect, async (req, res) => {
  try {
    const users = await User.find({ isAdmin: false }).select('-password');
    res.json({ users });
  } catch (err) {
    console.error('Fetch users error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Get all admins (admin only)
router.get('/admins', adminProtect, async (req, res) => {
  try {
    const admins = await User.find({ isAdmin: true }).select('-password');
    res.json({ admins });
  } catch (err) {
    console.error('Fetch admins error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Delete user (admin only)
router.delete('/users/:id', adminProtect, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }
    res.json({ msg: 'User deleted successfully' });
  } catch (err) {
    console.error('Delete user error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

// Update user role (admin only)
router.put('/users/:id/role', adminProtect, async (req, res) => {
  try {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ msg: 'Invalid role' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role, isAdmin: role === 'admin' },
      { new: true }
    ).select('-password');

    res.json({ user });
  } catch (err) {
    console.error('Update role error:', err);
    res.status(500).json({ msg: 'Server error' });
  }
});

module.exports = router;
