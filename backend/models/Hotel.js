const mongoose = require('mongoose');

const hotelSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] } // Removed index: '2dsphere' from here
  },
  address: String,
  category: String,
  rating: Number,
  reviews: Number,
  imageUrl: String,
  website: String,
  phone: String,
  destination: String,
  priceRange: String,
  amenities: [String],
  xid: { type: String, unique: true }
}, { timestamps: true });

// Create indexes in one place only
hotelSchema.index({ name: 'text', destination: 'text' });
hotelSchema.index({ 'location.coordinates': '2dsphere' });

module.exports = mongoose.model('Hotel', hotelSchema);