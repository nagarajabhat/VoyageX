// src/pages/MyWishlistPage.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Link, useNavigate } from 'react-router-dom';
import { getWishlist } from '../api/user';
import PlaceCard from '../components/PlaceCard';
import { HeartIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

// --- Helper Components ---
const LoadingSpinner = () => (
    <div className="min-h-[200px] flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
    </div>
);

const ErrorDisplay = ({ message }) => (
    <div className="text-center p-8 bg-red-50 rounded-xl max-w-md mx-auto mt-10 shadow-sm border border-red-100">
        <h2 className="text-xl font-bold text-red-700 mb-2">Oops! Something went wrong.</h2>
        <p className="text-gray-600">{message || 'Could not fetch data. Please try again later.'}</p>
    </div>
);

// --- Tour Package Card Component ---
const TourPackageCard = ({ pkg, onRemove }) => {
  return (
    <motion.div
      className="group relative overflow-hidden rounded-2xl cursor-pointer h-full"
      whileHover={{ y: -8, transition: { duration: 0.3 } }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-blue-600/20 to-purple-600/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10"></div>
      
      <div className="relative bg-slate-800/50 backdrop-blur-md border border-white/10 group-hover:border-blue-400/30 transition-all duration-300 rounded-2xl overflow-hidden shadow-xl group-hover:shadow-2xl h-full flex flex-col">
        <div className="relative h-48 overflow-hidden group-hover:opacity-90 transition-opacity duration-300">
          <img
            src={pkg.image}
            alt={pkg.destination || pkg.title}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent"></div>
        </div>

        <div className="p-6 flex-1 flex flex-col">
          <h3 className="text-xl font-bold text-white mb-2 group-hover:text-blue-300 transition-colors line-clamp-2">
            {pkg.destination || pkg.title}
          </h3>

          <p className="text-sm text-gray-400 mb-4">
            {pkg.countries?.join(', ') || pkg.location}
          </p>

          <div className="flex justify-between items-center mb-4 pb-4 border-b border-white/10">
            <div>
              <p className="text-xs text-gray-500 mb-1">Duration</p>
              <p className="text-white font-semibold">{pkg.duration}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-gray-500 mb-1">Price</p>
              <p className="text-lg font-bold text-blue-300">{pkg.price}</p>
            </div>
          </div>

          <div className="flex gap-2 mt-auto">
            <Link
              to={`/tour-package/${pkg.type}/${pkg.id}`}
              className="flex-1 py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-lg transition-all duration-300 text-center"
            >
              View Details
            </Link>
            <button
              onClick={() => onRemove(pkg.id, pkg.type)}
              className="px-4 py-2 bg-red-600/20 hover:bg-red-600/40 text-red-300 rounded-lg transition-all duration-300 border border-red-400/30"
            >
              Remove
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
// --- End Helper Components ---

const MyWishlistPage = () => {
    const { user, token, loading: authLoading, wishlist } = useAuth();
    const navigate = useNavigate();
    
    // This local state will hold the full Place objects
    const [savedPlaces, setSavedPlaces] = useState([]);
    const [savedTourPackages, setSavedTourPackages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Tour packages data
    const visaFreeTourPackages = [
      {
        id: 1,
        type: 'visa-free',
        destination: "Southeast Asia Paradise",
        countries: ["Thailand", "Vietnam", "Cambodia"],
        duration: "7 Days",
        price: "$899",
        image: "https://images.unsplash.com/photo-1488646953014-85cb44e25828?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: 2,
        type: 'visa-free',
        destination: "European Discovery",
        countries: ["France", "Italy", "Spain"],
        duration: "10 Days",
        price: "$1,299",
        image: "https://images.unsplash.com/photo-1488747807830-63789f68bb65?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: 3,
        type: 'visa-free',
        destination: "Middle East Wonders",
        countries: ["UAE", "Qatar", "Saudi Arabia"],
        duration: "8 Days",
        price: "$1,099",
        image: "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: 4,
        type: 'visa-free',
        destination: "Caribbean Escape",
        countries: ["Dominica", "Barbados", "Grenada"],
        duration: "6 Days",
        price: "$799",
        image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
      }
    ];

    const groupTourPackages = [
      {
        id: 1,
        type: 'group',
        title: "Mountain Adventure Group Tour",
        location: "Swiss Alps",
        groupSize: "8-15 People",
        price: "$1,499",
        duration: "5 Days",
        image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: 2,
        type: 'group',
        title: "Cultural Heritage Tour",
        location: "India & Nepal",
        groupSize: "10-20 People",
        price: "$899",
        duration: "8 Days",
        image: "https://images.unsplash.com/photo-1481627834876-b7833e8f5570?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: 3,
        type: 'group',
        title: "Beach Retreat Group Tour",
        location: "Maldives",
        groupSize: "6-12 People",
        price: "$1,799",
        duration: "7 Days",
        image: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80",
      },
      {
        id: 4,
        type: 'group',
        title: "Safari Adventure Tour",
        location: "Kenya & Tanzania",
        groupSize: "8-16 People",
        price: "$2,099",
        duration: "10 Days",
        image: "https://images.unsplash.com/photo-1516426122078-c23e76319801?auto=format&fit=crop&w=800&q=80",
      }
    ];

    // Load places on mount
    useEffect(() => {
        if (!authLoading) {
            if (!user || !token) {
                navigate('/login');
                return;
            }
            
            setLoading(true);
            setError(null);
            
            getWishlist(token)
                .then(data => {
                    setSavedPlaces(data);
                })
                .catch(err => {
                    console.error("Fetch wishlist error:", err.message);
                    setError(err.message || "Failed to load your wishlist.");
                })
                .finally(() => {
                    setLoading(false);
                });
        }
    }, [user, token, authLoading, navigate]);

    // Load tour packages from localStorage
    useEffect(() => {
        const wishlisted = JSON.parse(localStorage.getItem('tourPackageWishlist') || '[]');
        const allPackages = [...visaFreeTourPackages, ...groupTourPackages];
        
        const wishlistedPackages = allPackages.filter(pkg => 
          wishlisted.some(w => w.id === pkg.id && w.type === pkg.type)
        );
        
        setSavedTourPackages(wishlistedPackages);
    }, []);

    // This effect listens for changes in the global wishlist (from AuthContext)
    useEffect(() => {
        setSavedPlaces(currentPlaces => 
            currentPlaces.filter(place => wishlist.has(place._id))
        );
    }, [wishlist]);

    // Remove from tour package wishlist
    const removeFromWishlist = (packageId, packageType) => {
        const wishlisted = JSON.parse(localStorage.getItem('tourPackageWishlist') || '[]');
        const filtered = wishlisted.filter(w => !(w.id === packageId && w.type === packageType));
        localStorage.setItem('tourPackageWishlist', JSON.stringify(filtered));
        
        setSavedTourPackages(prev => 
          prev.filter(pkg => !(pkg.id === packageId && pkg.type === packageType))
        );
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 py-12 px-4">
            <div className="container mx-auto max-w-7xl">
                <h1 className="text-4xl font-bold text-white mb-12">My Wishlist ❤️</h1>

                {loading ? (
                    <LoadingSpinner />
                ) : error ? (
                    <ErrorDisplay message={error} />
                ) : savedPlaces.length === 0 && savedTourPackages.length === 0 ? (
                    // Show empty state if user has no saved items
                    <div className="text-center p-8 bg-slate-800/50 backdrop-blur-md rounded-xl shadow-sm border border-white/10 max-w-md mx-auto">
                        <HeartIcon className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                        <h2 className="text-xl font-semibold text-white mb-2">Your Wishlist is Empty</h2>
                        <p className="text-gray-400">You haven't saved any places or tours yet. Start exploring!</p>
                        <Link to="/" className="mt-6 inline-block bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold px-6 py-2 rounded-lg hover:from-blue-700 hover:to-purple-700 transition shadow-lg hover:shadow-blue-500/50">
                            Explore Now
                        </Link>
                    </div>
                ) : (
                    <>
                        {/* Tour Packages Section */}
                        {savedTourPackages.length > 0 && (
                            <div className="mb-16">
                                <h2 className="text-3xl font-bold text-white mb-8">Saved Tour Packages ({savedTourPackages.length})</h2>
                                <motion.div 
                                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                >
                                    {savedTourPackages.map((pkg) => (
                                        <TourPackageCard
                                            key={`${pkg.type}-${pkg.id}`}
                                            pkg={pkg}
                                            onRemove={removeFromWishlist}
                                        />
                                    ))}
                                </motion.div>
                            </div>
                        )}

                        {/* Places Section */}
                        {savedPlaces.length > 0 && (
                            <div>
                                <h2 className="text-3xl font-bold text-white mb-8">Saved Places ({savedPlaces.length})</h2>
                                <motion.div 
                                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                >
                                    {savedPlaces.map((place) => (
                                        <PlaceCard
                                            key={place._id}
                                            place={place}
                                        />
                                    ))}
                                </motion.div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default MyWishlistPage;