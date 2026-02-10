const mongoose = require('mongoose');

const transportationSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: String,
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] } // Removed index: '2dsphere' from here
  },
  address: String,
  category: String,
  type: String,
  website: String,
  phone: String,
  destination: String,
  xid: { type: String, unique: true }
}, { timestamps: true });

// Create indexes in one place only
transportationSchema.index({ name: 'text', destination: 'text' });
transportationSchema.index({ 'location.coordinates': '2dsphere' });

module.exports = mongoose.model('Transportation', transportationSchema);