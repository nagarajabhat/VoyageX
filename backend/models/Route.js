const mongoose = require('mongoose');

const stepSchema = new mongoose.Schema(
  {
    instruction: String,
    mode: String, // bus/train/walk/etc
    duration: Number, // minutes
    distance: Number, // meters
  },
  { _id: false }
);

const routeSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  source: { name: String, coordinates: [Number] },
  destination: { name: String, coordinates: [Number] },
  steps: [stepSchema],
  totalDuration: Number,
  totalDistance: Number,
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Route', routeSchema);