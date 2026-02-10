const jwt = require('jsonwebtoken');
const User = require('../models/User');

const PASSWORD_REQUIREMENTS = {
  length: /.{8,}/,
  uppercase: /[A-Z]/,
  number: /[0-9]/,
  specialChar: /[^A-Za-z0-9]/,
};

// Helper function to build user response object
const buildUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  bio: user.bio,
  profilePhoto: user.profilePhoto,
  countriesVisited: user.countriesVisited,
  totalTrips: user.totalTrips,
  savedPlaces: user.savedPlaces,
  role: user.role,
  isAdmin: user.isAdmin
});

const registerUser = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ msg: 'Please provide name, email, and password' });
    }

    const isPasswordValid = Object.values(PASSWORD_REQUIREMENTS).every(regex => regex.test(password));
    if (!isPasswordValid) {
      return res.status(400).json({ msg: 'Password must be at least 8 characters long, contain an uppercase letter, a number, and a special character' });
    }

    const userExists = await User.findOne({ $or: [{ email }, { name }] });
    if (userExists) {
      return res.status(400).json({ msg: 'Email or name already exists' });
    }

    const user = new User({ name, email, password });
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

    res.status(201).json({
      user: buildUserResponse(user),
      token,
    });
  } catch (err) {
    console.error('Signup error:', err.message, err.stack);
    res.status(500).json({ msg: 'Server error during signup' });
  }
};

const loginUser = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      return res.status(400).json({ msg: 'Please provide email and password' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ msg: 'Invalid email or password' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid email or password' });
    }

    const expiresIn = rememberMe ? '7d' : '1h';
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn });

    res.json({
      user: buildUserResponse(user),
      token,
    });
  } catch (err) {
    console.error('Login error:', err.message, err.stack);
    res.status(500).json({ msg: 'Server error during login' });
  }
};

const registerAdmin = async (req, res, next) => {
  try {
    const { name, email, password, adminSecret } = req.body;

    // Verify admin secret key (remove quotes if they exist)
    const expectedSecret = process.env.ADMIN_SECRET_KEY?.replace(/^"|"$/g, '');
    if (adminSecret !== expectedSecret) {
      return res.status(403).json({ msg: 'Invalid admin secret key' });
    }

    if (!name || !email || !password) {
      return res.status(400).json({ msg: 'Please provide name, email, and password' });
    }

    const isPasswordValid = Object.values(PASSWORD_REQUIREMENTS).every(regex => regex.test(password));
    if (!isPasswordValid) {
      return res.status(400).json({ msg: 'Password must be at least 8 characters long, contain an uppercase letter, a number, and a special character' });
    }

    const userExists = await User.findOne({ $or: [{ email }, { name }] });
    if (userExists) {
      return res.status(400).json({ msg: 'Email or name already exists' });
    }

    const admin = new User({ 
      name, 
      email, 
      password,
      role: 'admin',
      isAdmin: true
    });
    await admin.save();

    const token = jwt.sign({ id: admin._id, isAdmin: true }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      user: buildUserResponse(admin),
      token,
    });
  } catch (err) {
    console.error('Admin signup error:', err.message, err.stack);
    res.status(500).json({ msg: 'Server error during admin signup' });
  }
};

const loginAdmin = async (req, res, next) => {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      return res.status(400).json({ msg: 'Please provide email and password' });
    }

    const admin = await User.findOne({ email, isAdmin: true });
    if (!admin) {
      return res.status(400).json({ msg: 'Invalid email or password' });
    }

    const isMatch = await admin.matchPassword(password);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Invalid email or password' });
    }

    const expiresIn = rememberMe ? '7d' : '1h';
    const token = jwt.sign({ id: admin._id }, process.env.JWT_SECRET, { expiresIn });

    res.json({
      user: buildUserResponse(admin),
      token,
    });
  } catch (err) {
    console.error('Admin login error:', err.message, err.stack);
    res.status(500).json({ msg: 'Server error during admin login' });
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ msg: 'Please provide both current and new passwords' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ msg: 'User not found' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ msg: 'Incorrect current password' });
    }

    const isPasswordValid = Object.values(PASSWORD_REQUIREMENTS).every(regex => regex.test(newPassword));
    if (!isPasswordValid) {
      return res.status(400).json({ msg: 'New password must be at least 8 characters long, contain an uppercase letter, a number, and a special character' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ msg: 'Password updated successfully' });
  } catch (err) {
    console.error('Change password error:', err.message, err.stack);
    res.status(500).json({ msg: 'Server error during password change' });
  }
};

module.exports = { registerUser, loginUser, registerAdmin, loginAdmin, changePassword };
