// src/components/ReviewsList.js
import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { getReviewsForPlace, deleteReview } from '../api/Places';
import ReviewForm from './ReviewForm';
import { StarIcon, TrashIcon, UserCircleIcon, PencilIcon } from '@heroicons/react/24/solid';
import { motion, AnimatePresence } from 'framer-motion';

// Helper component for a single star
const Star = ({ filled }) => (
    <StarIcon className={`h-5 w-5 ${filled ? 'text-yellow-400' : 'text-gray-300'}`} />
);

// Helper component for displaying the rating
const RatingDisplay = ({ rating }) => (
    <div className="flex">
        {[...Array(5)].map((_, i) => (
            <Star key={i} filled={i < rating} />
        ))}
    </div>
);

// Helper component for the loading spinner
const LoadingSpinner = () => (
    <div className="flex justify-center items-center py-10">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-600"></div>
    </div>
);

// --- ✨ MODIFIED REVIEWITEM COMPONENT ---
// Now accepts `onUpdateOrDelete` prop
const ReviewItem = ({ review, currentUserId, onUpdateOrDelete }) => {
    const { token } = useAuth();
    const [isDeleting, setIsDeleting] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const backendUrl = 'http://localhost:5000';
    
    const profilePhoto = review.user.profilePhoto
        ? `${backendUrl}${review.user.profilePhoto}`
        : null;

    const handleDelete = async () => {
        if (!window.confirm('Are you sure you want to delete this review?')) return;
        
        setIsDeleting(true);
        try {
            await deleteReview(review._id, token);
            onUpdateOrDelete(); // ✨ Call the combined prop
        } catch (err) {
            console.error('Failed to delete review:', err);
            alert('Failed to delete review. Please try again.');
            setIsDeleting(false);
        }
    };

    // Handler when an edit is successfully submitted
    const handleUpdateSuccess = (updatedReview) => {
        setIsEditing(false); // Close the edit form
        onUpdateOrDelete(); // ✨ Call the combined prop
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -50, transition: { duration: 0.3 } }}
            className="py-6 border-b border-gray-100 last:border-b-0"
        >
            {isEditing ? (
                // --- RENDER EDIT FORM ---
                <ReviewForm
                    placeId={review.place}
                    reviewToEdit={review}
                    onSubmitSuccess={handleUpdateSuccess}
                    onCancelEdit={() => setIsEditing(false)}
                />
            ) : (
                // --- RENDER REVIEW DISPLAY ---
                <div className="flex items-start space-x-4">
                    {profilePhoto ? (
                        <img
                            src={profilePhoto}
                            alt={review.user.name}
                            className="h-10 w-10 rounded-full object-cover"
                        />
                    ) : (
                        <UserCircleIcon className="h-10 w-10 text-gray-400" />
                    )}
                    <div className="flex-1">
                        <div className="flex justify-between items-center">
                            <div>
                                <span className="font-semibold text-gray-800">{review.user.name}</span>
                                <p className="text-xs text-gray-500">
                                    {new Date(review.createdAt).toLocaleDateString('en-US', {
                                        year: 'numeric', month: 'long', day: 'numeric'
                                    })}
                                </p>
                            </div>
                            <RatingDisplay rating={review.rating} />
                        </div>
                        <p className="text-gray-700 my-3 prose prose-sm max-w-none">
                            {review.text}
                        </p>
                        
                        {review.images && review.images.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-3">
                                {review.images.map((image, index) => (
                                    <img
                                        key={index}
                                        src={`${backendUrl}${image}`}
                                        alt={`Review ${index + 1}`}
                                        className="h-24 w-24 rounded-lg object-cover border border-gray-200"
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                    {/* Edit/Delete Buttons (only for review owner) */}
                    {currentUserId === review.user._id && (
                        <div className="flex flex-col space-y-2 ml-2">
                            <button
                                onClick={() => setIsEditing(true)}
                                className="text-gray-400 hover:text-blue-600 transition"
                                title="Edit this review"
                            >
                                <PencilIcon className="h-5 w-5" />
                            </button>
                            <button
                                onClick={handleDelete}
                                disabled={isDeleting}
                                className="text-gray-400 hover:text-red-600 transition disabled:opacity-50"
                                title="Delete this review"
                            >
                                {isDeleting ? (
                                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-red-500"></div>
                                ) : (
                                    <TrashIcon className="h-5 w-5" />
                                )}
                            </button>
                        </div>
                    )}
                </div>
            )}
        </motion.div>
    );
};

// Main ReviewsList Component
const ReviewsList = ({ placeId, onReviewChange }) => {
    const { user } = useAuth();
    const [reviews, setReviews] = useState([]);
    const [status, setStatus] = useState('loading');
    const [error, setError] = useState(null);

    // Fetch reviews function
    const fetchReviews = useCallback(async () => {
        try {
            setStatus('loading');
            const data = await getReviewsForPlace(placeId);
            setReviews(data);
            setStatus('success');
        } catch (err) {
            console.error('Failed to fetch reviews:', err);
            setError(err.message || 'Could not load reviews.');
            setStatus('error');
        }
    }, [placeId]);

    // Initial fetch on component mount
    useEffect(() => {
        fetchReviews();
    }, [fetchReviews]);
    
    // Check if the current user has already posted a review
    const userReview = user ? reviews.find(review => review.user._id === user._id) : null;
    const userHasReviewed = Boolean(userReview);
    
    // Find out if the user's review is currently in edit mode
    // We get this by finding the review and checking its `isEditing` state,
    // but that state is inside the child.
    // Instead, we just check if a user has a review.
    // We will let the ReviewItem manage its own edit state.
    
    // --- ✨ THE FIX (ITEM 1) ---
    // This function is called by the ReviewForm (on create)
    const onReviewSubmitSuccess = (newReview) => {
        fetchReviews();   // Refetch reviews list locally
        onReviewChange(); // Tell parent to refetch place data (for rating/count)
    };
    
    // This function is called by ReviewItem (on update or delete)
    const onUpdateOrDelete = () => {
        fetchReviews();   // Refetch reviews list locally
        onReviewChange(); // Tell parent to refetch place data
    };
    // ---

    return (
        <div className="divide-y divide-gray-100">
            {/* --- Review Form --- */}
            {user && !userHasReviewed && (
                <div className="py-6">
                    <h4 className="text-lg font-semibold text-gray-900 mb-4">Leave a Review</h4>
                    <ReviewForm
                        placeId={placeId}
                        onSubmitSuccess={onReviewSubmitSuccess}
                    />
                </div>
            )}
            {user && userHasReviewed && (
                 <div className="py-6 text-center text-gray-600 bg-gray-50 rounded-lg">
                    You've already reviewed this place.
                </div>
            )}
            {!user && (
                 <div className="py-6 text-center text-gray-600 bg-gray-50 rounded-lg">
                    Please <a href="/login" className="text-blue-600 font-medium hover:underline">log in</a> to leave a review.
                </div>
            )}

            {/* --- Reviews List --- */}
            <div className="pt-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-2">
                    {reviews.length} {reviews.length === 1 ? 'Review' : 'Reviews'}
                </h4>
                {status === 'loading' && <LoadingSpinner />}
                {status === 'error' && (
                    <div className="text-center py-10 text-red-600">{error}</div>
                )}
                {status === 'success' && (
                    <>
                        {reviews.length === 0 ? (
                            <div className="text-center py-10 text-gray-500">
                                Be the first to review this place!
                            </div>
                        ) : (
                            <AnimatePresence>
                                {reviews.map(review => (
                                    <ReviewItem
                                        key={review._id}
                                        review={review}
                                        currentUserId={user?._id}
                                        onUpdateOrDelete={onUpdateOrDelete} // ✨ Pass the combined prop
                                    />
                                ))}
                            </AnimatePresence>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default ReviewsList;