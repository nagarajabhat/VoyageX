// src/components/ReviewForm.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
// --- ✨ NEW IMPORT ---
import { createReview, updateReview } from '../api/Places'; // Import updateReview
import { StarIcon, PhotoIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { motion } from 'framer-motion';

// Star rating input component
const StarRatingInput = ({ rating, setRating }) => (
    <div className="flex space-x-1">
        {[...Array(5)].map((_, index) => {
            const ratingValue = index + 1;
            return (
                <button
                    type="button"
                    key={ratingValue}
                    className="focus:outline-none"
                    onClick={() => setRating(ratingValue)}
                >
                    <StarIcon
                        className={`h-7 w-7 transition-colors ${
                            ratingValue <= rating ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-300'
                        }`}
                    />
                </button>
            );
        })}
    </div>
);

// File preview component
const FilePreview = ({ file, onRemove }) => {
    const [preview, setPreview] = useState(null);

    // Create object URL for new file uploads
    useEffect(() => {
        if (file instanceof File) {
            const objectUrl = URL.createObjectURL(file);
            setPreview(objectUrl);
            return () => URL.revokeObjectURL(objectUrl); // Cleanup
        } else if (typeof file === 'string') {
            // This is for existing image URLs (from edit mode)
            const backendUrl = 'http://localhost:5000';
            setPreview(`${backendUrl}${file}`);
        }
    }, [file]);


    if (!preview) return null;

    return (
        <div className="relative w-24 h-24 rounded-lg overflow-hidden border border-gray-200">
            <img src={preview} alt={file.name || 'review image'} className="w-full h-full object-cover" />
            {/* Only show remove button if onRemove is provided */}
            {onRemove && (
                <button
                    type="button"
                    onClick={onRemove}
                    className="absolute top-0.5 right-0.5 bg-black/50 text-white rounded-full p-0.5"
                >
                    <XMarkIcon className="h-4 w-4" />
                </button>
            )}
        </div>
    );
};


// --- ✨ MODIFIED COMPONENT (ITEM 5) ---
const ReviewForm = ({ placeId, reviewToEdit, onSubmitSuccess, onCancelEdit }) => {
    const { token } = useAuth();
    
    // Check if we are in "edit" mode
    const isEditMode = Boolean(reviewToEdit);

    const [rating, setRating] = useState(0);
    const [text, setText] = useState('');
    const [files, setFiles] = useState([]); // Holds File objects for new uploads
    const [existingImages, setExistingImages] = useState([]); // Holds image paths for edits
    const [error, setError] = useState(null);
    const [isLoading, setIsLoading] = useState(false);

    // Pre-fill the form if we are in edit mode
    useEffect(() => {
        if (isEditMode) {
            setRating(reviewToEdit.rating);
            setText(reviewToEdit.text);
            setExistingImages(reviewToEdit.images || []);
            setFiles([]); // Clear any pending new files
        }
    }, [isEditMode, reviewToEdit]);

    const handleFileChange = (e) => {
        const selectedFiles = Array.from(e.target.files);
        // On edit, we don't allow adding new photos for simplicity
        if (isEditMode) {
            setError('Image uploads cannot be changed during an edit.');
            return;
        }
        if (files.length + selectedFiles.length > 5) {
            setError('You can only upload a maximum of 5 images.');
            return;
        }
        setError(null);
        setFiles(prevFiles => [...prevFiles, ...selectedFiles]);
    };

    const removeFile = (index) => {
        setFiles(prevFiles => prevFiles.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        
        if (rating === 0) {
            setError('Please select a star rating.');
            return;
        }
        if (!text.trim()) {
            setError('Please write a review.');
            return;
        }

        setIsLoading(true);

        try {
            if (isEditMode) {
                // --- UPDATE LOGIC ---
                const reviewData = { text, rating };
                // Call the update API (sends JSON, not FormData)
                const updatedReview = await updateReview(reviewToEdit._id, reviewData, token);
                onSubmitSuccess(updatedReview); // Pass updated review back
            } else {
                // --- CREATE LOGIC ---
                const formData = new FormData();
                formData.append('rating', rating);
                formData.append('text', text);
                files.forEach(file => {
                    formData.append('images', file);
                });
                
                const newReview = await createReview(placeId, formData, token);
                // Reset form
                setRating(0);
                setText('');
                setFiles([]);
                onSubmitSuccess(newReview); // Pass new review back
            }
        } catch (err) {
            console.error('Failed to submit review:', err);
            setError(err.message || `Failed to ${isEditMode ? 'update' : 'submit'} review.`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="p-3 bg-red-50 text-red-700 text-sm rounded-lg"
                >
                    {error}
                </motion.div>
            )}
            
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Your Rating</label>
                <StarRatingInput rating={rating} setRating={setRating} />
            </div>

            <div>
                <label htmlFor="review-text" className="block text-sm font-medium text-gray-700 mb-1">Your Review</label>
                <textarea
                    id="review-text"
                    rows={4}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Share your experience..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
            </div>

            {/* File Upload Section - Disabled in Edit Mode */}
            <div>
                <label className={`block text-sm font-medium mb-1 ${isEditMode ? 'text-gray-400' : 'text-gray-700'}`}>
                    {isEditMode ? 'Existing Photos' : 'Add Photos (up to 5)'}
                </label>
                <div className="flex flex-wrap items-center gap-3">
                    {/* Previews for existing images (edit mode) */}
                    {isEditMode && existingImages.map((image, index) => (
                        <FilePreview
                            key={index}
                            file={image} // Pass the string path
                            onRemove={null} // No remove function
                        />
                    ))}

                    {/* Previews for new files (create mode) */}
                    {!isEditMode && files.map((file, index) => (
                        <FilePreview
                            key={index}
                            file={file} // Pass the File object
                            onRemove={() => removeFile(index)}
                        />
                    ))}
                    
                    {/* Upload Button (create mode only) */}
                    {!isEditMode && files.length < 5 && (
                        <label className="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-gray-500 cursor-pointer hover:bg-gray-50">
                            <PhotoIcon className="h-8 w-8" />
                            <span className="text-xs mt-1">Add Photo</span>
                            <input
                                type="file"
                                className="hidden"
                                multiple
                                accept="image/png, image/jpeg, image/gif, image/webp"
                                onChange={handleFileChange}
                            />
                        </label>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-3">
                {isEditMode && (
                    <button
                        type="button"
                        onClick={onCancelEdit}
                        className="w-1/2 p-3 bg-gray-200 text-gray-700 font-bold rounded-lg hover:bg-gray-300 transition"
                    >
                        Cancel
                    </button>
                )}
                <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full p-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition disabled:opacity-50 flex items-center justify-center"
                >
                    {isLoading ? (
                        <>
                            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                            {isEditMode ? 'Updating...' : 'Submitting...'}
                        </>
                    ) : (
                        isEditMode ? 'Update Review' : 'Submit Review'
                    )}
                </button>
            </div>
        </form>
    );
};

export default ReviewForm;