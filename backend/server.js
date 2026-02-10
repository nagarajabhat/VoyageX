require('dotenv').config(); // MUST be the very first line

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const compression = require('compression');
const multer = require('multer');
const path = require('path');

const User = require('./models/User');
const { protect } = require('./middleware/authMiddleware');

// Route imports
const placeRoutes = require('./routes/placeRoutes');
const syncRoutes = require('./routes/syncRoutes');
const ingestionRoutes = require('./routes/ingestionRoutes');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const userRoutes = require('./routes/userRoutes');
// --- NEW DIRECTIONS ROUTE IMPORT ---
const directionsRoutes = require('./routes/directionsRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGO_URI;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:3000';

// --- Global Middleware Setup ---
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(compression());
console.log(`CORS Config: Allowing origin: ${CLIENT_URL}`);
app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// --- Static Files ---
app.use('/uploads', express.static(path.join(__dirname, 'Uploads')));


// --- MongoDB Connection ---
mongoose.connect(MONGODB_URI, { maxPoolSize: 10, serverSelectionTimeoutMS: 5000, socketTimeoutMS: 45000 })
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB connection error:', err));


// --- Multer Setup ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = 'Uploads/profiles/';
    require('fs').mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const userId = req.user ? req.user.id : 'guest';
    cb(null, `${Date.now()}-${userId}${path.extname(file.originalname)}`);
  }
});
const fileFilter = (req, file, cb) => {
  const validTypes = ['image/jpeg', 'image/png', 'image/gif'];
  if (validTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, and GIF images are allowed'), false);
  }
};
const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });


// --- Rate Limiter ---
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, 
  max: 1000, 
  message: 'Too many requests, try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// --- ✨ DISABLED RATE LIMITER FOR DEV ---
// app.use('/api', limiter);
console.log("✅ Rate limiter is DISABLED for development.");


// --- API Routes Mounting ---
app.use('/api/auth', authRoutes);         // Handles Login, Signup
app.use('/api/admin', adminRoutes);       // Admin panel routes
app.use('/api/places', placeRoutes);       // Handles Search, GetByID, Hotels, AND Availability
app.use('/api/sync', syncRoutes);          // Internal sync routes
app.use('/api/ingestion', ingestionRoutes);  // Internal ingestion routes
app.use('/api/bookings', bookingRoutes);
app.use('/api/reviews', reviewRoutes);     // Handles creating and getting reviews
app.use('/api/user', userRoutes);          // Handles wishlist, etc.
// --- MOUNTED DIRECTIONS ROUTES ---
app.use('/api/directions', directionsRoutes); // Handles fetching routes/distances


// --- Profile Routes (Protected) ---
app.put('/api/profile', protect, upload.single('profilePhoto'), async (req, res, next) => {
  try {
    const { name, bio, countriesVisited, totalTrips } = req.body;
    const userId = req.user.id;
    if (name && (name.trim() === '' || name.length > 30)) { return res.status(400).json({ error: 'Name must be 1-30 characters' }); }
    if (bio && bio.length > 150) { return res.status(400).json({ error: 'Bio must be 150 characters or less' }); }
    if (name) {
      const existingUser = await User.findOne({ name: name.trim(), _id: { $ne: userId } });
      if (existingUser) { return res.status(409).json({ error: 'Name already taken' }); }
    }

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (bio !== undefined) updateData.bio = bio.trim();
    if (req.file) updateData.profilePhoto = `/uploads/profiles/${req.file.filename}`;
    if (countriesVisited !== undefined) {
      const numCountries = parseInt(countriesVisited, 10);
      if (!isNaN(numCountries) && numCountries >= 0) { updateData.countriesVisited = numCountries; }
      else { return res.status(400).json({ error: 'Invalid number for countries visited' }); }
    }
    if (totalTrips !== undefined) {
      const numTrips = parseInt(totalTrips, 10);
      if (!isNaN(numTrips) && numTrips >= 0) { updateData.totalTrips = numTrips; }
      else { return res.status(400).json({ error: 'Invalid number for total trips' }); }
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updateData, { new: true, runValidators: true }).select('-password');
    if (!updatedUser) { return res.status(404).json({ error: 'User not found during update' }); }
    res.json({ user: updatedUser, message: 'Profile updated successfully' });
  } catch (err) { next(err); }
});

app.get('/api/profile', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) { return res.status(404).json({ error: 'User not found' }); }
    res.json({ user });
  } catch (err) { next(err); }
});


// --- Error Handling (Should be LAST) ---
app.use((req, res) => {
  console.log(`[404 Not Found] ${req.method} ${req.originalUrl}`);
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
       if (err.code === 'LIMIT_FILE_SIZE') { return res.status(400).json({ error: 'File too large. Max 5MB allowed.' }); }
       return res.status(400).json({ error: `File upload error: ${err.message}`});
    } else if (err.message === 'Only JPEG, PNG, and GIF images are allowed'){
        return res.status(400).json({ error: err.message });
    }
    console.error(`[${new Date().toISOString()}] Server Error on ${req.method} ${req.originalUrl}:`, err.stack);
    res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

// --- Start Server ---
app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));