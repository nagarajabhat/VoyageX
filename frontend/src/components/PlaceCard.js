import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { StarIcon, MapPinIcon } from '@heroicons/react/24/solid';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import { HeartIcon as HeartIconOutline } from '@heroicons/react/24/outline';
import { useAuth } from '../hooks/useAuth';
import PropTypes from 'prop-types';

// --- WishlistButton Component ---
const WishlistButton = ({ placeId }) => {
    const { user, wishlist, toggleWishlist, loading } = useAuth();
    const [isSaving, setIsSaving] = useState(false);

    if (!user || loading) {
        return null; 
    }

    const isSaved = wishlist.has(placeId);

    const handleClick = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        setIsSaving(true);
        await toggleWishlist(placeId);
        setIsSaving(false);
    };

    const Icon = isSaved ? HeartIconSolid : HeartIconOutline;
    
    return (
        <button
            onClick={handleClick}
            disabled={isSaving}
            className={`absolute top-3 left-3 z-20 p-2 bg-white/80 backdrop-blur-sm rounded-full shadow-md transition-all hover:scale-110 disabled:opacity-50
                ${isSaved ? 'text-red-500' : 'text-gray-700 hover:text-red-500'}
            `}
            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
        >
            {isSaving ? (
                <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-blue-600"></div>
            ) : (
                <Icon className="h-5 w-5" />
            )}
        </button>
    );
};


const PlaceCard = ({ place, sortBy }) => {
    const [imageLoaded, setImageLoaded] = useState(false);
    const [imageError, setImageError] = useState(false);
    const [isInView, setIsInView] = useState(false);
    const cardRef = useRef(null);

    // Intersection Observer
    useEffect(() => {
        const currentCardRef = cardRef.current;
        if (!currentCardRef) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);
                    observer.unobserve(entry.target);
                }
            }, { rootMargin: '100px', threshold: 0.1 }
        );
        observer.observe(currentCardRef);
        return () => { if (currentCardRef) { observer.unobserve(currentCardRef); } };
    }, []);

    // Fallback image logic
    const categoryKeyword = place.category || place.details?.placeType || 'landmark';
    // --- BUGFIX #1 ---
    // Corrected https-:// to https://
    const fallbackImageOnError = `https://source.unsplash.com/400x250/?${encodeURIComponent(categoryKeyword)},travel,architecture,fallback`;
    const fallbackImageInitial = `https://source.unsplash.com/400x250/?${encodeURIComponent(categoryKeyword)},travel,architecture`;
    // --- END BUGFIX ---
    const finalImageUrl = imageError ? fallbackImageOnError : (place.imageUrl || fallbackImageInitial);

    // Image load/error handlers
    const handleImageLoad = () => setImageLoaded(true);
    const handleImageError = () => { setImageError(true); setImageLoaded(true); };

    // Rating Display Logic
    const displayRating = (place.rating && place.rating > 0) ? place.rating.toFixed(1) : 'N/A';
    
    const placeId = place._id;

    // Conditional classes for highlighting
    const ratingHighlightClass = sortBy === 'rating' ? 'ring-2 ring-yellow-400 ring-offset-2' : 'shadow-md';
    const reviewsHighlightClass = sortBy === 'reviews' ? 'text-blue-600 font-bold' : 'text-gray-500';

    return (
        <div ref={cardRef} className="relative rounded-2xl overflow-hidden cursor-pointer group transition-all duration-300 hover:shadow-2xl hover:scale-105 bg-slate-700/50 backdrop-blur-md border border-white/10 hover:border-blue-400/30 hover:bg-slate-700/70">
            <Link to={`/place/${place._id || place.xid}`} className="block h-full flex flex-col">
                {/* Image Section */}
                <div className="relative flex-shrink-0">
                    {placeId && <WishlistButton placeId={placeId} />}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="w-full h-48 bg-slate-600 relative overflow-hidden">
                        {isInView && (
                            <img
                                src={finalImageUrl}
                                alt={`${place.name || 'Place'} in ${place.destination || 'location'}`}
                                className={`w-full h-full object-cover transition-all duration-500 ${imageLoaded ? 'opacity-100 scale-100 group-hover:scale-110' : 'opacity-0 scale-110'}`}
                                loading="lazy" decoding="async"
                                onLoad={handleImageLoad} onError={handleImageError}
                            />
                        )}
                        {(!imageLoaded && isInView) && (
                            <div className="absolute inset-0 bg-gradient-to-r from-slate-600 to-slate-700 animate-pulse flex items-center justify-center">
                                <svg className="w-12 h-12 text-slate-400" fill="currentColor" viewBox="0 0 20 20"> <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" /> </svg>
                            </div>
                        )}
                         {!isInView && <div className="absolute inset-0 bg-slate-600"></div>}
                    </div>

                    {/* Rating Badge */}
                    <div className="absolute top-3 right-3 z-20">
                        <div className={`bg-white/90 backdrop-blur-sm px-3 py-1 rounded-full flex items-center transition-all shadow-lg ${ratingHighlightClass}`}>
                            <StarIcon className="h-4 w-4 text-yellow-400 mr-1" aria-hidden="true" />
                            <span className="text-sm font-bold text-gray-900">{displayRating}</span>
                        </div>
                    </div>
                </div>

                {/* Card Content Section */}
                <div className="relative z-20 p-4 flex-grow flex flex-col">
                    <h3 className="text-lg font-bold text-white mb-2 line-clamp-2 leading-tight group-hover:text-blue-300 transition-colors">
                        {place.name || 'Unnamed Place'}
                    </h3>
                    {place.description && (
                        <p className="text-gray-300 text-sm mb-3 line-clamp-2 leading-relaxed flex-grow">{place.description}</p>
                    )}
                    <div className="flex items-center justify-between text-xs mt-auto border-t border-white/10 pt-3">
                        <div className="flex items-center min-w-0 mr-2">
                            <MapPinIcon className="h-4 w-4 mr-1 flex-shrink-0 text-blue-300" />
                            <span className="truncate text-gray-300" title={place.destination}>
                                {place.destination || 'Unknown location'}
                            </span>
                        </div>
                        <div className={`flex-shrink-0 text-gray-400 transition-colors ${reviewsHighlightClass}`}>
                            <span>({place.reviews || 0})</span>
                        </div>
                    </div>
                    {Array.isArray(place.tags) && place.tags.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                            {place.tags.slice(0, 2).map((tag, index) => (
                                <span key={index} className="px-2 py-0.5 bg-blue-500/20 text-blue-300 text-[11px] rounded-full capitalize border border-blue-400/30 hover:border-blue-300/50 transition-colors">
                                    {tag.replace(/[._]/g, ' ')}
                                </span>
                            ))}
                            {place.tags.length > 2 && (
                                <span className="px-2 py-0.5 bg-slate-500/20 text-slate-400 text-[11px] rounded-full border border-slate-400/30">
                                    +{place.tags.length - 2}
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </Link>
        </div>
    );
};

PlaceCard.propTypes = {
    place: PropTypes.shape({
        _id: PropTypes.string,
        xid: PropTypes.string,
        name: PropTypes.string,
        description: PropTypes.string,
        imageUrl: PropTypes.string,
        rating: PropTypes.number,
        reviews: PropTypes.number,
        destination: PropTypes.string,
        category: PropTypes.string,
        details: PropTypes.shape({ placeType: PropTypes.string }),
        tags: PropTypes.arrayOf(PropTypes.string),
    }).isRequired,
    sortBy: PropTypes.string,
};

PlaceCard.defaultProps = {
    sortBy: 'searchScore',
};

export default PlaceCard;