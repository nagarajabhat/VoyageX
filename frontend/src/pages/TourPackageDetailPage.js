import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { HeartIcon, ShareIcon, ArrowLeftIcon, MapPinIcon, CalendarDaysIcon, UsersIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartSolidIcon } from '@heroicons/react/24/solid';
import { useAuth } from '../hooks/useAuth';
import PaymentGateway from '../components/PaymentGateway';

const TourPackageDetailPage = () => {
  const { packageId, packageType } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  
  const [pkg, setPkg] = useState(null);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [showPaymentGateway, setShowPaymentGateway] = useState(false);
  const [bookingData, setBookingData] = useState({
    travelers: 1,
    startDate: '',
    fullName: '',
    email: '',
    phone: '',
    specialRequests: ''
  });
  const [bookingStatus, setBookingStatus] = useState('idle'); // idle, loading, success, error

  // Tour packages data (same as HomePage)
  const visaFreeTourPackages = [
    {
      id: 1,
      destination: "Southeast Asia Paradise",
      countries: ["Thailand", "Vietnam", "Cambodia"],
      duration: "7 Days",
      price: "$899",
      priceNum: 899,
      image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80",
      highlights: ["Bangkok City Tour", "Angkor Wat", "Mekong Cruise"],
      includes: ["Flights", "Hotels (5-star)", "Daily Meals", "Guided Tours", "Travel Insurance", "Airport Transfers"],
      description: "Discover the magic of Southeast Asia with our carefully curated tour covering Thailand, Vietnam, and Cambodia. Experience vibrant cultures, ancient temples, and breathtaking landscapes.",
      itinerary: [
        { day: 1, activity: "Arrival in Bangkok - City tour and Thai massage", meals: "Dinner" },
        { day: 2, activity: "Bangkok temples - Grand Palace and Wat Pho", meals: "Breakfast, Lunch, Dinner" },
        { day: 3, activity: "Flight to Vietnam - Hanoi sightseeing", meals: "Breakfast, Lunch, Dinner" },
        { day: 4, activity: "Halong Bay cruise", meals: "Breakfast, Lunch, Dinner" },
        { day: 5, activity: "Hanoi - Old Quarter exploration", meals: "Breakfast, Lunch, Dinner" },
        { day: 6, activity: "Flight to Cambodia - Angkor Wat sunrise tour", meals: "Breakfast, Lunch, Dinner" },
        { day: 7, activity: "Departure or extend stay", meals: "Breakfast" }
      ],
      reviews: [
        { author: "John Doe", rating: 5, text: "Amazing experience! Highly recommended." },
        { author: "Sarah Smith", rating: 5, text: "Best trip of my life!" }
      ],
      bestFor: ["First-time travelers", "Culture enthusiasts", "Adventure seekers"],
      visa: "No visa required for most nationalities"
    },
    {
      id: 2,
      destination: "European Discovery",
      countries: ["France", "Italy", "Spain"],
      duration: "10 Days",
      price: "$1,299",
      priceNum: 1299,
      image: "https://images.unsplash.com/photo-1488747807830-63789f68bb65?auto=format&fit=crop&w=800&q=80",
      highlights: ["Eiffel Tower", "Colosseum", "Sagrada Familia"],
      includes: ["International Flights", "4-star Hotels", "Daily Breakfast", "Guided City Tours", "Museum Entries", "Travel Insurance"],
      description: "Experience the charm, history, and romance of Europe's most iconic destinations. From the Eiffel Tower to the Colosseum, explore centuries of art and architecture.",
      itinerary: [
        { day: 1, activity: "Arrival in Paris", meals: "Dinner" },
        { day: 2, activity: "Eiffel Tower, Louvre Museum", meals: "Breakfast, Lunch, Dinner" },
        { day: 3, activity: "Versailles Palace day trip", meals: "Breakfast, Lunch, Dinner" },
        { day: 4, activity: "Flight to Rome", meals: "Breakfast, Lunch, Dinner" },
        { day: 5, activity: "Colosseum and Roman Forum", meals: "Breakfast, Lunch, Dinner" },
        { day: 6, activity: "Vatican City tour", meals: "Breakfast, Lunch, Dinner" },
        { day: 7, activity: "Flight to Barcelona", meals: "Breakfast, Lunch, Dinner" },
        { day: 8, activity: "Sagrada Familia and Park Güell", meals: "Breakfast, Lunch, Dinner" },
        { day: 9, activity: "Barcelona beaches and Gothic Quarter", meals: "Breakfast, Lunch, Dinner" },
        { day: 10, activity: "Departure", meals: "Breakfast" }
      ],
      reviews: [
        { author: "Emma Wilson", rating: 5, text: "Perfectly organized tour!" },
        { author: "Michael Brown", rating: 5, text: "Worth every penny!" }
      ],
      bestFor: ["History lovers", "Art enthusiasts", "Couples"],
      visa: "EU Schengen visa may be required"
    },
    {
      id: 3,
      destination: "Middle East Wonders",
      countries: ["UAE", "Qatar", "Saudi Arabia"],
      duration: "8 Days",
      price: "$1,099",
      priceNum: 1099,
      image: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=800&q=80",
      highlights: ["Burj Khalifa", "Desert Safari", "Pearl District"],
      includes: ["Round-trip Flights", "5-star Hotels", "All Meals", "Desert Safari", "Shopping Mall Tour", "Visa Assistance"],
      description: "Explore the wonders of the Middle East with luxurious accommodations and exclusive experiences. From modern skyscrapers to ancient desert landscapes.",
      itinerary: [
        { day: 1, activity: "Arrival in Dubai", meals: "Dinner" },
        { day: 2, activity: "Burj Khalifa and shopping", meals: "Breakfast, Lunch, Dinner" },
        { day: 3, activity: "Desert safari and dune bashing", meals: "Breakfast, Lunch, Dinner" },
        { day: 4, activity: "Abu Dhabi - Sheikh Zayed Mosque", meals: "Breakfast, Lunch, Dinner" },
        { day: 5, activity: "Flight to Qatar - Doha city tour", meals: "Breakfast, Lunch, Dinner" },
        { day: 6, activity: "Pearl District and beaches", meals: "Breakfast, Lunch, Dinner" },
        { day: 7, activity: "Flight to Saudi Arabia - Riyadh", meals: "Breakfast, Lunch, Dinner" },
        { day: 8, activity: "Departure", meals: "Breakfast" }
      ],
      reviews: [
        { author: "Hassan Ahmed", rating: 5, text: "Luxurious and well-planned!" },
        { author: "Fatima Khan", rating: 5, text: "Excellent service throughout!" }
      ],
      bestFor: ["Luxury travelers", "Shopping enthusiasts", "Desert lovers"],
      visa: "Visa on arrival or e-visa available"
    },
    {
      id: 4,
      destination: "Caribbean Escape",
      countries: ["Dominica", "Barbados", "Grenada"],
      duration: "6 Days",
      price: "$799",
      priceNum: 799,
      image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
      highlights: ["Beach Resort", "Water Sports", "Island Hopping"],
      includes: ["Flights", "Beachfront Hotels", "All Meals", "Water Sports", "Island Tours", "Snorkeling Equipment"],
      description: "Escape to paradise with white sandy beaches, crystal-clear waters, and vibrant island culture. Perfect for relaxation and adventure.",
      itinerary: [
        { day: 1, activity: "Arrival in Dominica", meals: "Dinner" },
        { day: 2, activity: "Beach day and snorkeling", meals: "Breakfast, Lunch, Dinner" },
        { day: 3, activity: "Island hopping to Barbados", meals: "Breakfast, Lunch, Dinner" },
        { day: 4, activity: "Water sports and beach resort", meals: "Breakfast, Lunch, Dinner" },
        { day: 5, activity: "Flight to Grenada - Spice island tour", meals: "Breakfast, Lunch, Dinner" },
        { day: 6, activity: "Departure", meals: "Breakfast" }
      ],
      reviews: [
        { author: "Lisa Anderson", rating: 5, text: "Perfect beach vacation!" },
        { author: "David Lee", rating: 5, text: "Relaxing and beautiful!" }
      ],
      bestFor: ["Beach lovers", "Honeymooners", "Families"],
      visa: "No visa required for most nationalities"
    }
  ];

  const groupTourPackages = [
    {
      id: 1,
      title: "Mountain Adventure Group Tour",
      location: "Swiss Alps",
      groupSize: "8-15 People",
      price: "$1,499",
      priceNum: 1499,
      duration: "5 Days",
      image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=800&q=80",
      activities: ["Hiking", "Photography", "Mountain Biking"],
      discount: "15% Group Discount",
      includes: ["Cable Car Rides", "Mountain Guides", "Accommodation", "Meals", "Equipment Rental", "Group Activities"],
      description: "Experience the breathtaking beauty of the Swiss Alps with a group of fellow adventure seekers. Perfect for building connections while enjoying thrilling outdoor activities.",
      itinerary: [
        { day: 1, activity: "Arrival and orientation in Interlaken", meals: "Dinner" },
        { day: 2, activity: "Jungfrau region hiking", meals: "Breakfast, Lunch, Dinner" },
        { day: 3, activity: "Mountain biking trails", meals: "Breakfast, Lunch, Dinner" },
        { day: 4, activity: "Photography tour and alpine scenery", meals: "Breakfast, Lunch, Dinner" },
        { day: 5, activity: "Departure", meals: "Breakfast" }
      ],
      reviews: [
        { author: "Tom Harris", rating: 5, text: "Great group bonding experience!" },
        { author: "Rachel Green", rating: 5, text: "Amazing mountains and people!" }
      ],
      bestFor: ["Adventure lovers", "Photographers", "Active travelers"],
      minGroupSize: 8,
      maxGroupSize: 15
    },
    {
      id: 2,
      title: "Cultural Heritage Tour",
      location: "India & Nepal",
      groupSize: "10-20 People",
      price: "$899",
      priceNum: 899,
      duration: "8 Days",
      image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=80",
      activities: ["Temple Tours", "Local Markets", "Yoga"],
      discount: "20% Group Discount",
      includes: ["Flights", "Hotels", "Meals", "Guided Tours", "Yoga Classes", "Meditation Sessions"],
      description: "Immerse yourself in the rich cultural heritage of India and Nepal. Join a group to explore ancient temples, vibrant markets, and spiritual traditions.",
      itinerary: [
        { day: 1, activity: "Arrival in Delhi", meals: "Dinner" },
        { day: 2, activity: "Delhi monuments tour", meals: "Breakfast, Lunch, Dinner" },
        { day: 3, activity: "Flight to Agra - Taj Mahal visit", meals: "Breakfast, Lunch, Dinner" },
        { day: 4, activity: "Flight to Jaipur - Pink City tour", meals: "Breakfast, Lunch, Dinner" },
        { day: 5, activity: "Flight to Kathmandu - Temple tours", meals: "Breakfast, Lunch, Dinner" },
        { day: 6, activity: "Yoga and meditation", meals: "Breakfast, Lunch, Dinner" },
        { day: 7, activity: "Local markets and cultural performances", meals: "Breakfast, Lunch, Dinner" },
        { day: 8, activity: "Departure", meals: "Breakfast" }
      ],
      reviews: [
        { author: "Priya Sharma", rating: 5, text: "Spiritually enriching!" },
        { author: "James Wilson", rating: 5, text: "Life-changing experience!" }
      ],
      bestFor: ["Culture seekers", "Spiritual travelers", "Large groups"],
      minGroupSize: 10,
      maxGroupSize: 20
    },
    {
      id: 3,
      title: "Beach Retreat Group Tour",
      location: "Maldives",
      groupSize: "6-12 People",
      price: "$1,799",
      priceNum: 1799,
      duration: "7 Days",
      image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
      activities: ["Snorkeling", "Island Hopping", "Water Sports"],
      discount: "25% Group Discount",
      includes: ["Resort Stay", "All Meals", "Water Sports", "Boat Trips", "Snorkeling Gear", "Spa Access"],
      description: "Relax and enjoy paradise with your group at the stunning Maldives. Perfect for groups looking for luxury beach getaway with water adventures.",
      itinerary: [
        { day: 1, activity: "Arrival at Maldives", meals: "Dinner" },
        { day: 2, activity: "Snorkeling and reef exploration", meals: "Breakfast, Lunch, Dinner" },
        { day: 3, activity: "Island hopping", meals: "Breakfast, Lunch, Dinner" },
        { day: 4, activity: "Water sports and beach activities", meals: "Breakfast, Lunch, Dinner" },
        { day: 5, activity: "Spa day and relaxation", meals: "Breakfast, Lunch, Dinner" },
        { day: 6, activity: "Night fishing and gourmet dinner", meals: "Breakfast, Lunch, Dinner" },
        { day: 7, activity: "Departure", meals: "Breakfast" }
      ],
      reviews: [
        { author: "Marina Costa", rating: 5, text: "Tropical paradise!" },
        { author: "Chris Turner", rating: 5, text: "Best group vacation ever!" }
      ],
      bestFor: ["Beach lovers", "Luxury seekers", "Group celebrations"],
      minGroupSize: 6,
      maxGroupSize: 12
    },
    {
      id: 4,
      title: "Safari Adventure Tour",
      location: "Kenya & Tanzania",
      groupSize: "8-16 People",
      price: "$2,099",
      priceNum: 2099,
      duration: "10 Days",
      image: "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=800&q=80",
      activities: ["Wildlife Safari", "Game Drive", "Photography"],
      discount: "18% Group Discount",
      includes: ["Safari Vehicles", "Expert Guides", "Lodge Stays", "All Meals", "Park Fees", "Photography Equipment"],
      description: "Witness the incredible wildlife of Africa on an unforgettable group safari adventure. Experience the Great Migration and diverse ecosystems.",
      itinerary: [
        { day: 1, activity: "Arrival in Nairobi", meals: "Dinner" },
        { day: 2, activity: "Tsavo National Park game drive", meals: "Breakfast, Lunch, Dinner" },
        { day: 3, activity: "Game drives and wildlife photography", meals: "Breakfast, Lunch, Dinner" },
        { day: 4, activity: "Amboseli National Park", meals: "Breakfast, Lunch, Dinner" },
        { day: 5, activity: "Mount Kilimanjaro views", meals: "Breakfast, Lunch, Dinner" },
        { day: 6, activity: "Flight to Tanzania - Serengeti", meals: "Breakfast, Lunch, Dinner" },
        { day: 7, activity: "Great Migration safari", meals: "Breakfast, Lunch, Dinner" },
        { day: 8, activity: "Ngorongoro Crater exploration", meals: "Breakfast, Lunch, Dinner" },
        { day: 9, activity: "Zanzibar beaches and relaxation", meals: "Breakfast, Lunch, Dinner" },
        { day: 10, activity: "Departure", meals: "Breakfast" }
      ],
      reviews: [
        { author: "George Banda", rating: 5, text: "Incredible wildlife experience!" },
        { author: "Susan Clark", rating: 5, text: "Photography paradise!" }
      ],
      bestFor: ["Wildlife enthusiasts", "Photographers", "Adventure groups"],
      minGroupSize: 8,
      maxGroupSize: 16
    }
  ];

  // Get package data
  useEffect(() => {
    const packages = packageType === 'group' ? groupTourPackages : visaFreeTourPackages;
    const foundPackage = packages.find(p => p.id === parseInt(packageId));
    if (foundPackage) {
      setPkg(foundPackage);
    } else {
      navigate('/');
    }

    // Check if package is wishlisted (from localStorage for now)
    const wishlisted = JSON.parse(localStorage.getItem('tourPackageWishlist') || '[]');
    setIsWishlisted(wishlisted.some(w => w.id === parseInt(packageId) && w.type === packageType));
  }, [packageId, packageType, navigate]);

  const handleWishlistToggle = () => {
    const wishlisted = JSON.parse(localStorage.getItem('tourPackageWishlist') || '[]');
    const key = `${packageType}-${packageId}`;

    if (isWishlisted) {
      const filtered = wishlisted.filter(w => !(w.id === parseInt(packageId) && w.type === packageType));
      localStorage.setItem('tourPackageWishlist', JSON.stringify(filtered));
    } else {
      wishlisted.push({ id: parseInt(packageId), type: packageType, destination: pkg.destination || pkg.title });
      localStorage.setItem('tourPackageWishlist', JSON.stringify(wishlisted));
    }
    setIsWishlisted(!isWishlisted);
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    
    // Validate all fields
    if (!bookingData.fullName || !bookingData.email || !bookingData.phone || !bookingData.startDate) {
      alert('Please fill in all required fields');
      return;
    }

    // Open payment gateway
    setShowPaymentGateway(true);
  };

  const handlePaymentSuccess = (paymentData) => {
    // Save booking to localStorage
    const existingBookings = JSON.parse(localStorage.getItem('tourPackageBookings') || '[]');
    
    const newBooking = {
      id: 'PKG_' + Date.now(),
      packageId: parseInt(packageId),
      packageType: packageType,
      packageName: pkg.destination || pkg.title,
      price: pkg.priceNum,
      travelers: bookingData.travelers,
      totalCost: pkg.priceNum * bookingData.travelers,
      startDate: bookingData.startDate,
      duration: pkg.duration,
      fullName: bookingData.fullName,
      email: bookingData.email,
      phone: bookingData.phone,
      specialRequests: bookingData.specialRequests,
      bookingDate: new Date().toISOString(),
      paymentData: paymentData,
      status: 'confirmed'
    };

    existingBookings.push(newBooking);
    localStorage.setItem('tourPackageBookings', JSON.stringify(existingBookings));

    setBookingStatus('success');
    setTimeout(() => {
      setShowBookingForm(false);
      setShowPaymentGateway(false);
      setBookingStatus('idle');
      setBookingData({
        travelers: 1,
        startDate: '',
        fullName: '',
        email: '',
        phone: '',
        specialRequests: ''
      });
      // Navigate to bookings page
      navigate('/my-bookings');
    }, 2000);
  };

  if (!pkg) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <div className="text-white text-2xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur-md border-b border-white/10 px-4 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <motion.button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-blue-300 hover:text-blue-200 transition-colors"
            whileHover={{ x: -4 }}
          >
            <ArrowLeftIcon className="h-5 w-5" />
            Back
          </motion.button>
          <div className="flex items-center gap-4">
            <motion.button
              onClick={() => {}}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <ShareIcon className="h-5 w-5 text-gray-300" />
            </motion.button>
            <motion.button
              onClick={handleWishlistToggle}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              className="p-2 hover:bg-slate-800 rounded-lg transition-colors"
            >
              {isWishlisted ? (
                <HeartSolidIcon className="h-5 w-5 text-red-500" />
              ) : (
                <HeartIcon className="h-5 w-5 text-gray-300" />
              )}
            </motion.button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Package Details */}
          <div className="lg:col-span-2 space-y-8">
            {/* Hero Image */}
            <motion.div
              className="relative h-96 rounded-2xl overflow-hidden"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <img
                src={pkg.image}
                alt={pkg.destination || pkg.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
              <div className="absolute bottom-6 left-6">
                <h1 className="text-4xl font-bold text-white mb-2">
                  {pkg.destination || pkg.title}
                </h1>
                <div className="flex items-center gap-2 text-gray-300">
                  <MapPinIcon className="h-5 w-5" />
                  <span>{pkg.countries?.join(', ') || pkg.location}</span>
                </div>
              </div>
            </motion.div>

            {/* Description */}
            <motion.div
              className="bg-slate-800/50 backdrop-blur-md border border-white/10 rounded-2xl p-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <h2 className="text-2xl font-bold text-white mb-4">About This Package</h2>
              <p className="text-gray-300 leading-relaxed mb-6">{pkg.description}</p>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-blue-600/10 border border-blue-400/30 rounded-lg p-4">
                  <p className="text-sm text-gray-400 mb-1">Duration</p>
                  <p className="text-xl font-bold text-white flex items-center gap-2">
                    <CalendarDaysIcon className="h-5 w-5 text-blue-400" />
                    {pkg.duration}
                  </p>
                </div>
                <div className="bg-purple-600/10 border border-purple-400/30 rounded-lg p-4">
                  <p className="text-sm text-gray-400 mb-1">
                    {packageType === 'group' ? 'Group Size' : 'Group Size'}
                  </p>
                  <p className="text-xl font-bold text-white flex items-center gap-2">
                    <UsersIcon className="h-5 w-5 text-purple-400" />
                    {pkg.groupSize}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Itinerary */}
            <motion.div
              className="bg-slate-800/50 backdrop-blur-md border border-white/10 rounded-2xl p-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <h2 className="text-2xl font-bold text-white mb-6">Itinerary</h2>
              <div className="space-y-4">
                {pkg.itinerary.map((item, idx) => (
                  <div key={idx} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                        {item.day}
                      </div>
                      {idx < pkg.itinerary.length - 1 && (
                        <div className="w-1 h-16 bg-gradient-to-b from-blue-600 to-transparent mt-2"></div>
                      )}
                    </div>
                    <div className="pt-2 pb-4">
                      <p className="font-semibold text-white">{item.activity}</p>
                      <p className="text-sm text-gray-400 mt-1">{item.meals}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Inclusions */}
            <motion.div
              className="bg-slate-800/50 backdrop-blur-md border border-white/10 rounded-2xl p-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <h2 className="text-2xl font-bold text-white mb-6">What's Included</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {pkg.includes.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <CheckCircleIcon className="h-5 w-5 text-green-400 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-300">{item}</span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Reviews */}
            <motion.div
              className="bg-slate-800/50 backdrop-blur-md border border-white/10 rounded-2xl p-8"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <h2 className="text-2xl font-bold text-white mb-6">Guest Reviews</h2>
              <div className="space-y-4">
                {pkg.reviews.map((review, idx) => (
                  <div key={idx} className="border-l-4 border-blue-400 pl-4 py-2">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-semibold text-white">{review.author}</p>
                      <div className="flex gap-1">
                        {[...Array(review.rating)].map((_, i) => (
                          <span key={i} className="text-yellow-400">★</span>
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-300">{review.text}</p>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Right Column - Booking Card */}
          <div className="lg:col-span-1">
            <motion.div
              className="sticky top-28 bg-slate-800/50 backdrop-blur-md border border-white/10 rounded-2xl p-8 space-y-6"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
            >
              {/* Price */}
              <div>
                <p className="text-gray-400 text-sm mb-1">Starting from</p>
                <p className="text-4xl font-bold text-blue-300">{pkg.price}</p>
                {pkg.discount && (
                  <p className="text-green-400 text-sm mt-2 flex items-center gap-1">
                    ✓ {pkg.discount}
                  </p>
                )}
              </div>

              {/* Quick Info */}
              <div className="space-y-3 border-t border-white/10 pt-6">
                <div className="flex justify-between">
                  <span className="text-gray-400">Duration</span>
                  <span className="text-white font-semibold">{pkg.duration}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Group Size</span>
                  <span className="text-white font-semibold">{pkg.groupSize}</span>
                </div>
                {pkg.bestFor && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Best For</span>
                    <span className="text-white font-semibold text-right text-sm">{pkg.bestFor[0]}</span>
                  </div>
                )}
              </div>

              {/* Wishlist */}
              <motion.button
                onClick={handleWishlistToggle}
                className={`w-full py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all duration-300 ${
                  isWishlisted
                    ? 'bg-red-600/20 border border-red-400/30 text-red-300 hover:bg-red-600/30'
                    : 'bg-slate-700/50 border border-white/10 text-gray-300 hover:border-blue-400/30'
                }`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {isWishlisted ? (
                  <>
                    <HeartSolidIcon className="h-5 w-5" />
                    Saved to Wishlist
                  </>
                ) : (
                  <>
                    <HeartIcon className="h-5 w-5" />
                    Add to Wishlist
                  </>
                )}
              </motion.button>

              {/* Booking Button */}
              <motion.button
                onClick={() => setShowBookingForm(!showBookingForm)}
                className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold rounded-lg transition-all duration-300 shadow-lg hover:shadow-blue-500/50"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {showBookingForm ? 'Cancel' : 'Book Now'}
              </motion.button>

              {/* Booking Form */}
              {showBookingForm && (
                <motion.form
                  onSubmit={handleBookingSubmit}
                  className="space-y-4 border-t border-white/10 pt-6"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Number of Travelers</label>
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={bookingData.travelers}
                      onChange={(e) => setBookingData({ ...bookingData, travelers: parseInt(e.target.value) || 1 })}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400/50 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Start Date</label>
                    <input
                      type="date"
                      value={bookingData.startDate}
                      onChange={(e) => setBookingData({ ...bookingData, startDate: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400/50 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Full Name</label>
                    <input
                      type="text"
                      value={bookingData.fullName}
                      onChange={(e) => setBookingData({ ...bookingData, fullName: e.target.value })}
                      placeholder="Your full name"
                      className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400/50 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Email</label>
                    <input
                      type="email"
                      value={bookingData.email}
                      onChange={(e) => setBookingData({ ...bookingData, email: e.target.value })}
                      placeholder="your@email.com"
                      className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400/50 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Phone</label>
                    <input
                      type="tel"
                      value={bookingData.phone}
                      onChange={(e) => setBookingData({ ...bookingData, phone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                      className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400/50 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-gray-400 mb-2">Special Requests</label>
                    <textarea
                      value={bookingData.specialRequests}
                      onChange={(e) => setBookingData({ ...bookingData, specialRequests: e.target.value })}
                      placeholder="Any special requests or dietary requirements?"
                      className="w-full px-4 py-2 bg-slate-700/50 border border-white/10 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-blue-400/50 transition-colors resize-none h-20"
                    />
                  </div>

                  {/* Total Cost */}
                  <div className="bg-blue-600/10 border border-blue-400/30 rounded-lg p-4">
                    <div className="flex justify-between items-center">
                      <span className="text-gray-300">Total Cost</span>
                      <span className="text-2xl font-bold text-blue-300">
                        ${(pkg.priceNum * bookingData.travelers).toFixed(2)}
                      </span>
                    </div>
                  </div>

                  <motion.button
                    type="submit"
                    disabled={bookingStatus === 'loading'}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 text-white font-bold rounded-lg transition-all duration-300"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    {bookingStatus === 'loading' ? 'Processing...' : 'Confirm Booking'}
                  </motion.button>

                  {bookingStatus === 'success' && (
                    <div className="bg-green-600/20 border border-green-400/30 rounded-lg p-4 text-green-300 text-center">
                      Booking confirmed! Check your email for details.
                    </div>
                  )}

                  {bookingStatus === 'error' && (
                    <div className="bg-red-600/20 border border-red-400/30 rounded-lg p-4 text-red-300 text-center">
                      Booking failed. Please try again.
                    </div>
                  )}
                </motion.form>
              )}

              {/* Payment Gateway Modal */}
              <PaymentGateway
                isOpen={showPaymentGateway}
                onClose={() => setShowPaymentGateway(false)}
                amount={pkg.priceNum * bookingData.travelers}
                itemName={`${pkg.destination || pkg.title} (${bookingData.travelers} traveler${bookingData.travelers > 1 ? 's' : ''})`}
                onPaymentSuccess={handlePaymentSuccess}
                bookingData={bookingData}
              />
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TourPackageDetailPage;
