const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: true, 
      unique: true, 
      trim: true 
    },
    email: { 
      type: String, 
      required: true, 
      unique: true, 
      lowercase: true, 
      trim: true 
    },
    password: { 
      type: String, 
      required: true 
    },
    bio: { 
      type: String, 
      trim: true, 
      maxlength: 150, 
      default: '' 
    },
    profilePhoto: { 
      type: String, 
      default: '' 
    },
    countriesVisited: {
      type: Number,
      default: 0,
      min: 0
    },
    totalTrips: {
      type: Number,
      default: 0,
      min: 0
    },
    savedPlaces: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Place' }],
    savedRoutes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Route' }],
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    isAdmin: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  // --- ✨ CRITICAL FIX ---
  // Re-enabled this check. Without it, updating a user's profile
  // would re-hash their already-hashed password, locking them out.
  if (!this.isModified('password')) return next();
  // --- End Fix ---
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare passwords
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);