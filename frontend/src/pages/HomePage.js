// src/pages/HomePage.js
import React, { useState, useEffect } from 'react'; // Removed useMemo
import HeroSearch from '../components/HeroSearch';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion'; // Removed AnimatePresence
import { getFeaturedDestinations, getPopularPlaces } from '../api/Places';
import PlaceCard from '../components/PlaceCard';
// Import icons for the new section
import { GlobeAltIcon, CalendarDaysIcon, ChatBubbleLeftRightIcon, SparklesIcon, UserGroupIcon } from '@heroicons/react/24/outline';
import { CheckIcon } from '@heroicons/react/24/solid';

// --- Helper: Optimized Image Component ---
const OptimizedHomeImage = ({
  src,
  alt,
  className,
  children,
  priority = false
}) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const optimizeImageUrl = (url) => {
    if (!url || imageError) {
      // Static fallback
      return 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80';
    }
    if (url.includes('unsplash.com')) {
      // Optimize for 1200px width, good quality
      return url.replace(/(auto=format&)?(fit-crop&)?(w=\d+&)?(h=\d+&)?(q=\d+)?/, 'auto=format&fit-crop&w=1200&q=80');
    }
    return url;
  };

  const optimizedSrc = optimizeImageUrl(src);

  return (
    <div className={`relative ${className}`}>
      <img
        src={optimizedSrc}
        alt={alt}
        className={`w-full h-full object-cover transition-opacity duration-500 ${
          imageLoaded ? 'opacity-100' : 'opacity-0'
        }`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchpriority={priority ? 'high' : 'auto'}
        onLoad={() => setImageLoaded(true)}
        onError={() => {
          setImageError(true);
          setImageLoaded(true);
        }}
      />

      {!imageLoaded && (
        <div className="absolute inset-0 bg-gradient-to-r from-gray-200 to-gray-300 animate-pulse"></div>
      )}

      {children}
    </div>
  );
};

// --- Helper: Loading Skeletons ---
const FeaturedSkeletonCard = () => (
  <div className="bg-white rounded-xl shadow-md overflow-hidden animate-pulse">
    <div className="w-full h-64 bg-gray-200"></div>
    <div className="p-6">
      <div className="h-6 w-3/4 mb-3 bg-gray-200 rounded"></div>
      <div className="h-4 w-full mb-1 bg-gray-200 rounded"></div>
      <div className="h-4 w-5/6 mb-3 bg-gray-200 rounded"></div>
      <div className="flex items-center mt-4">
        <div className="h-5 w-5 bg-gray-200 rounded-full"></div>
        <div className="h-4 w-1/4 ml-2 bg-gray-200 rounded"></div>
      </div>
    </div>
  </div>
);

const PlaceCardSkeleton = () => (
    <div className="bg-white rounded-2xl shadow-md overflow-hidden animate-pulse border border-gray-100">
        <div className="h-48 bg-gray-200"></div>
        <div className="p-4">
            <div className="h-6 w-3/4 mb-3 bg-gray-200 rounded"></div>
            <div className="h-4 w-full mb-1 bg-gray-200 rounded"></div>
            <div className="h-4 w-5/6 mb-3 bg-gray-200 rounded"></div>
            <div className="flex justify-between items-center mt-4"> <div className="h-4 w-1/3 bg-gray-200 rounded"></div> <div className="h-4 w-1/4 bg-gray-200 rounded"></div> </div>
            <div className="mt-3 flex gap-1"> <div className="h-4 w-1/4 bg-gray-200 rounded-full"></div> <div className="h-4 w-1/3 bg-gray-200 rounded-full"></div> </div>
        </div>
    </div>
);

// --- Helper: Error Component ---
const LoadingError = ({ message = "Could not load content." }) => (
  <div className="col-span-1 md:col-span-2 lg:col-span-3 text-center p-8 bg-red-50 rounded-xl">
    <h3 className="text-lg font-semibold text-red-700">Oops!</h3>
    <p className="text-red-600 text-sm">{message}</p>
  </div>
);


// --- Animation Variants ---
const sectionVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: "easeOut" }
  }
};

const gridContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
};

// --- Content for "Why Choose Us" Section ---
const whyChooseUsItems = [
  {
    icon: GlobeAltIcon,
    title: "Global Selection",
    description: "Explore thousands of destinations and unique places worldwide."
  },
  {
    icon: CalendarDaysIcon,
    title: "Seamless Booking",
    description: "Plan your trip easily with our intuitive booking system."
  },
  {
    icon: ChatBubbleLeftRightIcon,
    title: "Trusted Reviews",
    description: "Make informed decisions with authentic reviews from fellow travelers."
  }
];

// --- Tour Packages Data ---
const visaFreeTourPackages = [
  {
    id: 1,
    destination: "Southeast Asia Paradise",
    countries: ["Thailand", "Vietnam", "Cambodia"],
    duration: "7 Days",
    price: "$899",
    image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80",
    highlights: ["Bangkok City Tour", "Angkor Wat", "Mekong Cruise"],
    includes: ["Flights", "Hotels", "Meals", "Tours"]
  },
  {
    id: 2,
    destination: "European Discovery",
    countries: ["France", "Italy", "Spain"],
    duration: "10 Days",
    price: "$1,299",
    image: "https://images.unsplash.com/photo-1488747807830-63789f68bb65?auto=format&fit=crop&w=800&q=80",
    highlights: ["Eiffel Tower", "Colosseum", "Sagrada Familia"],
    includes: ["Flights", "Hotels", "Meals", "Tours"]
  },
  {
    id: 3,
    destination: "Middle East Wonders",
    countries: ["UAE", "Qatar", "Saudi Arabia"],
    duration: "8 Days",
    price: "$1,099",
    image: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=800&q=80",
    highlights: ["Burj Khalifa", "Desert Safari", "Pearl District"],
    includes: ["Flights", "Hotels", "Meals", "Tours"]
  },
  {
    id: 4,
    destination: "Caribbean Escape",
    countries: ["Dominica", "Barbados", "Grenada"],
    duration: "6 Days",
    price: "$799",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
    highlights: ["Beach Resort", "Water Sports", "Island Hopping"],
    includes: ["Flights", "Hotels", "Meals", "Tours"]
  }
];

const groupTourPackages = [
  {
    id: 1,
    title: "Mountain Adventure Group Tour",
    location: "Swiss Alps",
    groupSize: "8-15 People",
    price: "$1,499",
    duration: "5 Days",
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=800&q=80",
    activities: ["Hiking", "Photography", "Mountain Biking"],
    discount: "15% Group Discount"
  },
  {
    id: 2,
    title: "Cultural Heritage Tour",
    location: "India & Nepal",
    groupSize: "10-20 People",
    price: "$899",
    duration: "8 Days",
    image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=80",
    activities: ["Temple Tours", "Local Markets", "Yoga"],
    discount: "20% Group Discount"
  },
  {
    id: 3,
    title: "Beach Retreat Group Tour",
    location: "Maldives",
    groupSize: "6-12 People",
    price: "$1,799",
    duration: "7 Days",
    image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
    activities: ["Snorkeling", "Island Hopping", "Water Sports"],
    discount: "25% Group Discount"
  },
  {
    id: 4,
    title: "Safari Adventure Tour",
    location: "Kenya & Tanzania",
    groupSize: "8-16 People",
    price: "$2,099",
    duration: "10 Days",
    image: "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=800&q=80",
    activities: ["Wildlife Safari", "Game Drive", "Photography"],
    discount: "18% Group Discount"
  }
];


const HomePage = () => {
  // --- State for Dynamic Data ---
  const [pageData, setPageData] = useState({
    featured: [],
    popular: [],
    status: 'loading', // 'loading', 'success', 'error'
    featuredError: null,
    popularError: null
  });
  const [activePackageTab, setActivePackageTab] = useState('visa-free');
  const navigate = useNavigate();

  // --- Data Fetching ---
  useEffect(() => {
    // Set status to loading on mount, in case user navigates back to this page
    setPageData(prev => ({ ...prev, status: 'loading' }));

    const fetchData = async () => {
      // Use allSettled to allow one section to load even if the other fails
      const [featuredResult, popularResult] = await Promise.allSettled([
        getFeaturedDestinations(),
        getPopularPlaces(6) // Fetch 6 popular places
      ]);

      const featuredData = featuredResult.status === 'fulfilled' ? featuredResult.value : [];
      const popularData = popularResult.status === 'fulfilled' ? popularResult.value : [];

      const featuredError = featuredResult.status === 'rejected' ? featuredResult.reason.message : null;
      const popularError = popularResult.status === 'rejected' ? popularResult.reason.message : null;

      setPageData({
        featured: featuredData,
        popular: popularData,
        status: 'success', // Set to success even if partial, errors are handled per-section
        featuredError: featuredError,
        popularError: popularError
      });
    };

    fetchData();
  }, []); // Empty array runs once on mount


  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* --- Premium Hero Section with Destination Background --- */}
      <section
        className="relative flex flex-col items-center justify-center py-24 px-4 min-h-[75vh] md:min-h-[80vh] overflow-hidden"
      >
        <div className="absolute inset-0 w-full h-full -z-20 overflow-hidden">
          {/* --- Dynamic Destination Background --- */}
          <OptimizedHomeImage
            src="https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=2000&q=80"
            alt="Exotic destination background"
            className="w-full h-full brightness-75 scale-105"
            priority={true}
          />
          {/* --- Multi-layered gradient overlay for depth --- */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/50 to-slate-900/80"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 via-transparent to-purple-600/20"></div>
        </div>

        {/* --- Animated particles/orbs for premium feel --- */}
        <div className="absolute top-10 left-10 w-32 h-32 bg-blue-400/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-20 right-10 w-40 h-40 bg-purple-400/10 rounded-full blur-3xl animate-pulse delay-1000"></div>

        {/* --- Hero Content with Premium Styling --- */}
        <motion.div
          className="w-full max-w-4xl mx-auto text-center relative z-10"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: "easeOut" }}
        >
          {/* --- Badge --- */}
          <motion.div
            className="inline-block mb-6 px-4 py-2 bg-gradient-to-r from-blue-400/20 to-purple-400/20 border border-blue-300/30 rounded-full"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <span className="text-sm font-semibold text-blue-200">✨ Discover Your Next Adventure</span>
          </motion.div>

          {/* --- Main Heading --- */}
          <motion.h1
            className="text-6xl md:text-7xl font-black text-white mb-6 drop-shadow-2xl leading-tight"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
          >
            Explore the <span className="bg-gradient-to-r from-blue-300 via-blue-200 to-purple-300 bg-clip-text text-transparent">World</span> with VoyageX
          </motion.h1>

          {/* --- Subheading --- */}
          <motion.p
            className="text-xl md:text-2xl text-blue-100 mb-10 max-w-2xl mx-auto font-light leading-relaxed drop-shadow-lg"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            Find your next adventure, discover hidden gems, and create unforgettable memories across stunning destinations worldwide.
          </motion.p>

          {/* --- Hero Search Component --- */}
          <motion.div
            className="rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 p-8 shadow-2xl"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.6 }}
          >
            <HeroSearch />
          </motion.div>
        </motion.div>

        {/* --- Scroll indicator --- */}
        <motion.div
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <svg className="w-6 h-6 text-blue-300" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" viewBox="0 0 24 24" stroke="currentColor">
            <path d="M19 14l-7 7m0 0l-7-7m7 7V3"></path>
          </svg>
        </motion.div>
      </section>

      {/* --- Featured Destinations Section --- */}
      <motion.section
        className="py-20 px-4 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900"
        variants={sectionVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
      >
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-16"
            variants={sectionVariants}
          >
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-300 via-blue-200 to-purple-300 bg-clip-text text-transparent mb-4">
              Featured Destinations
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Handpicked destinations curated for unforgettable experiences
            </p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            variants={gridContainerVariants}
            initial="hidden"
            animate={pageData.status === 'success' && !pageData.featuredError && pageData.featured.length > 0 ? "visible" : "hidden"}
          >
            {pageData.status === 'loading' && (
              [...Array(3)].map((_, i) => <FeaturedSkeletonCard key={i} />)
            )}

            {pageData.status === 'success' && !pageData.featuredError && pageData.featured.length > 0 && (
              pageData.featured.map((destination, index) => (
                <motion.div
                  key={destination._id || index}
                  variants={cardVariants}
                  whileHover={{ y: -10, transition: { duration: 0.3 } }}
                  className="group"
                >
                  <Link
                    to={`/search?q=${encodeURIComponent(destination.name)}`}
                    className="relative block h-full"
                  >
                    <div className="bg-slate-700/50 backdrop-blur-md rounded-2xl shadow-xl overflow-hidden group-hover:shadow-2xl group-hover:bg-slate-700/70 transition-all duration-300 border border-white/10 h-full flex flex-col hover:border-blue-400/30">
                      <OptimizedHomeImage
                        src={destination.imageUrl}
                        alt={destination.name}
                        className="w-full h-64 group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="p-6 flex flex-col flex-grow">
                        <h3 className="text-2xl font-bold text-white group-hover:text-blue-300 transition-colors">{destination.name}</h3>
                        <p className="text-gray-300 mt-2 flex-grow text-sm leading-relaxed">{destination.description}</p>
                        <div className="flex items-center mt-4 pt-4 border-t border-white/10">
                          <div className="flex text-yellow-400">
                            {[...Array(5)].map((_, i) => (
                              <svg key={i} className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                            ))}
                          </div>
                          <span className="ml-2 text-white font-semibold">{destination.rating?.toFixed(1) || 'N/A'}</span>
                          <span className="ml-2 text-gray-400 text-sm">({destination.reviews || 0} reviews)</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))
            )}

            {pageData.status === 'success' && (pageData.featuredError || pageData.featured.length === 0) && (
              <LoadingError message={pageData.featuredError || "No featured destinations found."} />
            )}
          </motion.div>
        </div>
      </motion.section>

      {/* --- Popular Places Section --- */}
      <motion.section
        className="py-20 px-4 bg-gradient-to-b from-slate-900 to-slate-800 relative overflow-hidden"
        variants={sectionVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
      >
        {/* Background decoration */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/5 rounded-full blur-3xl -mr-20 -mt-20"></div>
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl -ml-20 -mb-20"></div>

        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div
            className="text-center mb-16"
            variants={sectionVariants}
          >
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-purple-300 via-blue-300 to-blue-200 bg-clip-text text-transparent mb-4">
              Popular Places
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Most visited and loved locations by our travelers
            </p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            variants={gridContainerVariants}
            initial="hidden"
            animate={pageData.status === 'success' && !pageData.popularError && pageData.popular.length > 0 ? "visible" : "hidden"}
          >
            {pageData.status === 'loading' && (
              [...Array(6)].map((_, i) => <PlaceCardSkeleton key={i} />)
            )}

            {pageData.status === 'success' && !pageData.popularError && pageData.popular.length > 0 && (
              pageData.popular.map((place) => (
                <motion.div
                  key={place._id || place.xid}
                  variants={cardVariants}
                  whileHover={{ y: -8, transition: { duration: 0.3 } }}
                >
                  <PlaceCard place={place} />
                </motion.div>
              ))
            )}

            {pageData.status === 'success' && (pageData.popularError || pageData.popular.length === 0) && (
              <LoadingError message={pageData.popularError || "No popular places found."} />
            )}
          </motion.div>
        </div>
      </motion.section>

      {/* --- Why Choose VoyageX Section with Premium Design --- */}
      <motion.section
        className="py-20 px-4 bg-gradient-to-b from-slate-800 via-slate-900 to-black relative overflow-hidden"
        variants={sectionVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
      >
        {/* Premium background elements */}
        <div className="absolute inset-0">
          <div className="absolute top-20 left-1/4 w-72 h-72 bg-gradient-to-r from-blue-600/10 to-purple-600/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-20 right-1/4 w-96 h-96 bg-gradient-to-l from-blue-600/10 to-cyan-600/10 rounded-full blur-3xl"></div>
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          <motion.div
            className="text-center mb-16"
            variants={sectionVariants}
          >
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-300 via-cyan-300 to-purple-300 bg-clip-text text-transparent mb-4">
              Why Choose VoyageX?
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Experience travel planning like never before with our premium features
            </p>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8"
            variants={gridContainerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
          >
            {whyChooseUsItems.map((item, index) => (
              <motion.div
                key={index}
                variants={cardVariants}
                whileHover={{ y: -5, transition: { duration: 0.3 } }}
                className="group relative"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 to-purple-600/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-xl"></div>
                <div className="relative p-8 bg-slate-800/50 backdrop-blur-md rounded-2xl border border-white/10 group-hover:border-blue-400/30 transition-all duration-300 shadow-xl group-hover:shadow-2xl">
                  <div className="mb-4 inline-block p-3 bg-gradient-to-br from-blue-600/20 to-purple-600/20 rounded-lg border border-blue-400/30 group-hover:border-blue-300/50 transition-colors">
                    <item.icon className="h-8 w-8 text-blue-300 group-hover:text-blue-200 transition-colors" />
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-3 group-hover:text-blue-300 transition-colors">{item.title}</h3>
                  <p className="text-gray-400 group-hover:text-gray-300 transition-colors leading-relaxed">{item.description}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </motion.section>

      {/* --- Tour Packages Section --- */}
      <motion.section
        className="py-20 px-4 bg-slate-900/50 relative overflow-hidden"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={sectionVariants}
      >
        {/* Decorative background elements */}
        <div className="absolute inset-0">
          <div className="absolute top-10 right-1/4 w-80 h-80 bg-gradient-to-l from-blue-600/5 to-purple-600/5 rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 left-1/4 w-80 h-80 bg-gradient-to-r from-cyan-600/5 to-blue-600/5 rounded-full blur-3xl"></div>
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
          {/* Section Header */}
          <motion.div
            className="text-center mb-16"
            variants={sectionVariants}
          >
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-blue-300 via-cyan-300 to-purple-300 bg-clip-text text-transparent mb-4">
              Curated Tour Packages
            </h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">
              Explore specially designed packages for unforgettable experiences
            </p>
          </motion.div>

          {/* Tab Navigation */}
          <div className="flex justify-center gap-4 mb-12">
            <motion.button
              onClick={() => setActivePackageTab('visa-free')}
              className={`px-8 py-3 rounded-lg font-semibold transition-all duration-300 flex items-center gap-2 ${
                activePackageTab === 'visa-free'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/50'
                  : 'bg-slate-800/50 text-gray-300 border border-white/10 hover:border-blue-400/30'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <SparklesIcon className="h-5 w-5" />
              Visa-Free Packages
            </motion.button>
            <motion.button
              onClick={() => setActivePackageTab('group')}
              className={`px-8 py-3 rounded-lg font-semibold transition-all duration-300 flex items-center gap-2 ${
                activePackageTab === 'group'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg shadow-blue-500/50'
                  : 'bg-slate-800/50 text-gray-300 border border-white/10 hover:border-blue-400/30'
              }`}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <UserGroupIcon className="h-5 w-5" />
              Group Tours
            </motion.button>
          </div>

          {/* Packages Grid */}
          <motion.div
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
            variants={gridContainerVariants}
            initial="hidden"
            animate="visible"
          >
            {(activePackageTab === 'visa-free' ? visaFreeTourPackages : groupTourPackages).map((pkg, index) => (
              <motion.div
                key={pkg.id}
                variants={cardVariants}
                whileHover={{ y: -8, transition: { duration: 0.3 } }}
                className="group relative overflow-hidden rounded-2xl cursor-pointer"
              >
                {/* Card background glow */}
                <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10"></div>
                
                {/* Main Card */}
                <div className="relative bg-slate-800/50 backdrop-blur-md border border-white/10 group-hover:border-blue-400/30 transition-all duration-300 rounded-2xl overflow-hidden shadow-xl group-hover:shadow-2xl">
                  {/* Image Section */}
                  <div className="relative h-48 overflow-hidden group-hover:opacity-90 transition-opacity duration-300">
                    <img
                      src={pkg.image}
                      alt={activePackageTab === 'visa-free' ? pkg.destination : pkg.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent"></div>
                    
                    {/* Badge */}
                    <div className="absolute top-4 right-4">
                      {activePackageTab === 'visa-free' ? (
                        <div className="px-3 py-1 bg-gradient-to-r from-blue-600 to-cyan-600 rounded-full text-white text-xs font-semibold flex items-center gap-1">
                          <SparklesIcon className="h-4 w-4" />
                          Visa-Free
                        </div>
                      ) : (
                        <div className="px-3 py-1 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full text-white text-xs font-semibold flex items-center gap-1">
                          <UserGroupIcon className="h-4 w-4" />
                          Group Deal
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Content Section */}
                  <div className="p-6">
                    {/* Title */}
                    <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-300 transition-colors line-clamp-2">
                      {activePackageTab === 'visa-free' ? pkg.destination : pkg.title}
                    </h3>

                    {/* Subtitle */}
                    <p className="text-sm text-gray-400 mb-4">
                      {activePackageTab === 'visa-free' 
                        ? `${pkg.countries.join(', ')}`
                        : pkg.location
                      }
                    </p>

                    {/* Details Row */}
                    <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/10">
                      <div>
                        <p className="text-xs text-gray-500 mb-1">Duration</p>
                        <p className="text-white font-semibold">{pkg.duration}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500 mb-1">
                          {activePackageTab === 'visa-free' ? 'From' : 'Per Person'}
                        </p>
                        <p className="text-lg font-bold text-blue-300">{pkg.price}</p>
                      </div>
                    </div>

                    {/* Highlights/Activities */}
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 mb-2 uppercase tracking-wide">
                        {activePackageTab === 'visa-free' ? 'Highlights' : 'Activities'}
                      </p>
                      <ul className="space-y-2">
                        {(activePackageTab === 'visa-free' ? pkg.highlights : pkg.activities).slice(0, 2).map((item, i) => (
                          <li key={i} className="text-sm text-gray-300 flex items-start gap-2">
                            <CheckIcon className="h-4 w-4 text-green-400 mt-0.5 flex-shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Includes/Discount */}
                    <div className="mb-6">
                      <p className="text-xs font-semibold mb-2 px-3 py-1 bg-blue-600/20 rounded-full text-blue-300 inline-block">
                        {activePackageTab === 'visa-free' 
                          ? `Includes: ${pkg.includes.length} items`
                          : pkg.discount
                        }
                      </p>
                    </div>

                    {/* CTA Button */}
                    <motion.button
                      onClick={() => navigate(`/tour-package/${activePackageTab}/${pkg.id}`)}
                      className="w-full py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-300 shadow-lg hover:shadow-blue-500/50"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      Explore Package
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </motion.section>

      {/* --- CTA Section --- */}
      <motion.section
        className="py-20 px-4 bg-gradient-to-r from-blue-600/20 via-slate-900 to-purple-600/20 border-t border-white/10 relative overflow-hidden"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
      >
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIzMCIgY3k9IjMwIiByPSIyIiBmaWxsPSJ3aGl0ZSIgZmlsbC1vcGFjaXR5PSIwLjA1Ii8+PC9zdmc+')] opacity-40"></div>
        
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <motion.h2
            className="text-4xl md:text-5xl font-bold text-white mb-6"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            Ready to Explore?
          </motion.h2>
          <motion.p
            className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            Start your journey today and discover the most amazing destinations around the world.
          </motion.p>
          <motion.button
            className="px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-bold rounded-lg transition-all duration-300 shadow-lg hover:shadow-2xl hover:shadow-blue-500/50 transform hover:scale-105"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.98 }}
          >
            Start Your Adventure
          </motion.button>
        </div>
      </motion.section>
    </div>
  );
}

export default HomePage;