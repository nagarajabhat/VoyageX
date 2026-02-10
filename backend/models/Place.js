// models/Place.js
const mongoose = require('mongoose');

// --- Define the INDIVIDUAL Room Sub-Schema ---
const individualRoomSchema = new mongoose.Schema({
  roomNumber: { type: String, required: true, trim: true }, // e.g., '101', '205A'
  type: { type: String, required: true, trim: true },      // e.g., 'Standard Double', 'Deluxe King'
  capacity: { type: Number, required: true, min: 1 },      // Max guests for this specific room
  pricePerNight: { type: Number, required: true, min: 0 }
  // Add other room-specific details if needed (e.g., floor, view, amenities: ['wifi', 'balcony'])
}, { _id: false }); // Don't create separate _id for rooms subdocuments

const placeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  description: {
    type: String,
    default: 'No description available in English'
  },
  detailedDescription: {
    type: String,
    default: 'Detailed information in English is being updated for this location.'
  },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], index: '2dsphere' } // [longitude, latitude]
  },
  address: {
    type: String,
    default: 'Address information in English is not available'
  },
  category: {
    type: String,
    default: 'general',
    index: true
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0,
    index: true
  },
  reviews: {
    type: Number,
    default: 0,
    index: true
  },
  imageUrl: {
    type: String,
    default: 'https://source.unsplash.com/800x600/?landmark,travel' // Generic fallback
  },
  website: String,
  openingHours: {
    type: String,
    default: 'Not available' // More accurate default
  },
  tags: [String],
  source: {
    type: String,
    default: 'Geoapify'
  },
  xid: { // External ID from source (e.g., Geoapify place_id)
    type: String,
    unique: true,
    sparse: true, // Allows multiple docs to have null/missing xid, but unique if present
    index: true
  },
  phone: String,
  destination: { // City/Region name for grouping/searching
    type: String,
    required: true,
    index: true
  },
  country: String,
  city: String,

  // --- REPLACED rooms array definition ---
  rooms: [individualRoomSchema], // Array holds individual room objects if category is 'hotel'

  details: {
    internationalNames: {
      en: String
    },
    facilities: mongoose.Schema.Types.Mixed,
    accessibility: [String],
    bestTimeToVisit: [String],
    duration: {
      type: String,
      default: '1-2 hours'
    },
    priceRange: {
      type: String,
      default: 'Varies'
    },
    coordinates: {
      latitude: Number,
      longitude: Number
    },
    placeType: String,
    culturalSignificance: String,
    visitorTips: [String],
    historicalContext: String,
    features: [String]
  },
  wikipediaUrl: String,
  rawData: mongoose.Schema.Types.Mixed,
  searchScore: {
    type: Number,
    default: 0,
    index: true // Index for sorting
  },
  lastSynced: {
    type: Date,
    default: Date.now,
    index: true
  },
  popularity: {
    type: Number,
    default: 0,
    index: true
  }
}, {
  timestamps: true
});

// --- Indexes ---
placeSchema.index({ destination: 1, rating: -1 });
placeSchema.index({ category: 1, rating: -1 });
placeSchema.index({ 'location.coordinates': '2dsphere', rating: -1 });

placeSchema.index({
  name: 'text', description: 'text', destination: 'text', tags: 'text',
  'details.culturalSignificance': 'text'
}, {
  weights: { name: 10, destination: 5, tags: 3, description: 2, 'details.culturalSignificance': 1 },
  name: 'text_search_index'
});

// --- Static Methods ---
placeSchema.statics.searchWithOptimization = async function(query, options = {}) {
  const {
    limit = 20, skip = 0, sortBy = 'searchScore',
    lat, lng, radius = 25000, minRating = 0
  } = options;

  let filter = {
    $and: [
      { $text: { $search: query } },
      { rating: { $gte: minRating } },
      { name: { $ne: null, $ne: "", $ne: "Unnamed Attraction" } }
    ]
  };

  if (lat && lng && !isNaN(parseFloat(lat)) && !isNaN(parseFloat(lng))) {
    filter.$and.push({
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(radius),
        },
      },
    });
  }

  let sortStage = {};
  switch (sortBy) {
    case 'rating':
      sortStage = { rating: -1, reviews: -1 };
      break;
    case 'reviews':
      sortStage = { reviews: -1, rating: -1 };
      break;
    case 'searchScore':
    default:
      sortStage = { score: { $meta: "textScore" }, searchScore: -1, popularity: -1 };
      break;
  }

  const aggregationPipeline = [
    { $match: filter },
    {
      $addFields: {
        score: { $meta: "textScore" },
        searchScore: {
          $add: [
            { $multiply: ['$rating', 2.5] },
            { $multiply: [{ $log10: { $add: ['$reviews', 1] } }, 1.2] },
            '$popularity'
          ]
        }
      }
    },
    { $sort: sortStage },
    { $skip: skip },
    { $limit: limit },
    {
      $project: {
        _id: 1, name: 1, description: 1, location: 1, address: 1, category: 1,
        rating: 1, reviews: 1, imageUrl: 1, tags: 1, destination: 1, country: 1,
        city: 1, searchScore: 1, popularity: 1, createdAt: 1, updatedAt: 1,
        score: { $meta: "textScore" }
      }
    }
  ];

  try {
    const results = await this.aggregate(aggregationPipeline);
    return results;
  } catch (error) {
    console.error("Error during place search aggregation:", error);
    throw error;
  }
};

// --- Instance Methods ---
placeSchema.methods.incrementPopularity = function() {
  this.popularity = (this.popularity || 0) + 1;
};

// --- Middleware ---
placeSchema.pre('save', function(next) {
  // Recalculate searchScore if relevant fields change
  if (this.isModified('rating') || this.isModified('reviews') || this.isModified('popularity')) {
    // Ensure rating, reviews, popularity are numbers before calculation
    const rating = typeof this.rating === 'number' ? this.rating : 0;
    const reviews = typeof this.reviews === 'number' ? this.reviews : 0;
    const popularity = typeof this.popularity === 'number' ? this.popularity : 0;

    this.searchScore =
      (rating * 2.5) +
      (Math.log10(reviews + 1) * 1.2) + // Add 1 to avoid log10(0)
      popularity;
  }
  next();
});

module.exports = mongoose.model('Place', placeSchema);