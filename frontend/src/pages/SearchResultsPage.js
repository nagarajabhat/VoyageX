import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { searchPlaces, getSearchSuggestions } from '../api/Places';
import PlaceCard from '../components/PlaceCard';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronUpIcon, XMarkIcon } from '@heroicons/react/24/solid';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'; // Using outline variant

// --- Helper Components ---
const SkeletonCard = () => (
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

const ErrorDisplay = ({ message, onRetry }) => (
    <div className="text-center p-8 bg-red-50 rounded-xl max-w-md mx-auto mt-10">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Oops! Something went wrong.</h2>
        <p className="text-gray-600 mb-6">{message || 'Could not fetch results. Please check your connection or try again.'}</p>
        {onRetry && (<button onClick={onRetry} className="bg-blue-600 text-white font-bold px-6 py-3 rounded-lg shadow-lg hover:bg-blue-700 transition focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">Try Again</button>)}
    </div>
);

const EmptyState = ({ searchQuery }) => (
    <motion.div className="mt-12 max-w-2xl mx-auto text-center" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 10l4 4m0-4l-4 4" /></svg>
        <h3 className="text-2xl font-semibold text-gray-800 mb-4">
            {searchQuery ? `No results for "${searchQuery}"` : 'Find Your Next Adventure'}
        </h3>
        <p className="text-gray-600 mb-6">
            {searchQuery ? 'Try searching for something else or check your spelling.' : 'Search for a city, landmark, or attraction to begin.'}
        </p>
    </motion.div>
);
// --- End Helper Components ---

// --- useSearch Hook ---
const useSearch = (initialQuery, initialSortBy = 'searchScore') => {
    const { useReducer } = React; // Import useReducer locally or at top level
    const initialState = { status: 'idle', results: [], total: 0, currentPage: 1, error: null };
    const searchReducer = (state, action) => {
        switch (action.type) {
            case 'FETCH_INIT': return { ...state, status: 'loading', error: null };
            case 'FETCH_MORE_INIT': return { ...state, status: 'loadingMore', error: null };
            case 'FETCH_SUCCESS': return { ...state, status: 'success', results: action.payload.results || [], total: action.payload.total || 0, currentPage: action.payload.page || 1, error: null };
            case 'APPEND_SUCCESS':
                const newResults = (action.payload.results || []).filter(p => !state.results.some(existing => (existing._id || existing.xid) === (p._id || p.xid)));
                return { ...state, status: 'success', results: [...state.results, ...newResults], currentPage: action.payload.page || state.currentPage + 1, error: null };
            case 'FETCH_FAILURE':
                let errorMessage = 'Search failed. Please check connection or try again.';
                if (action.payload === 'Search failed.') { errorMessage = 'Could not complete search. Please try again.'; }
                else if (typeof action.payload === 'string') { errorMessage = action.payload; }
                return { ...state, status: 'error', error: errorMessage, results: state.results };
            case 'RESET': return initialState;
            default: throw new Error(`Unhandled action type: ${action.type}`);
        }
    };
    const [state, dispatch] = useReducer(searchReducer, initialState);
    const abortControllerRef = useRef(null);
    const executeSearch = useCallback(async (query, page = 1, sortBy = 'searchScore') => {
        if (!query || query.trim().length < 2) { dispatch({ type: 'RESET' }); return; }
        if (abortControllerRef.current) { abortControllerRef.current.abort(); }
        abortControllerRef.current = new AbortController();
        dispatch({ type: page > 1 ? 'FETCH_MORE_INIT' : 'FETCH_INIT' });
        try {
            const data = await searchPlaces(query, abortControllerRef.current.signal, { page, sortBy });
            if (abortControllerRef.current.signal.aborted) { return; }
            if (page > 1) { dispatch({ type: 'APPEND_SUCCESS', payload: { results: data.results || [], page } }); }
            else { dispatch({ type: 'FETCH_SUCCESS', payload: { results: data.results || [], total: data.total || 0, page } }); }
        } catch (err) {
            if (err.name !== 'CanceledError' && !abortControllerRef.current?.signal.aborted) {
                console.error("Search execution failed:", err);
                dispatch({ type: 'FETCH_FAILURE', payload: err.response?.data?.message || err.message || 'Search failed.' });
            } else { console.log("Search fetch cancelled or aborted."); }
        }
    }, []); // Empty deps array
    const retry = useCallback(() => { executeSearch(initialQuery, 1, initialSortBy); }, [initialQuery, initialSortBy, executeSearch]);
    return { ...state, retry, executeSearch };
};
// --- End useSearch Hook ---

// --- SearchResultsPage Component ---
const SearchResultsPage = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const urlQuery = useMemo(() => new URLSearchParams(location.search).get('q') || '', [location.search]);
    const [searchQuery, setSearchQuery] = useState(urlQuery);
    const [sortBy, setSortBy] = useState('searchScore');
    const [showScrollTop, setShowScrollTop] = useState(false);
    const [suggestions, setSuggestions] = useState([]);
    const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
    const { status, results, total, currentPage, error, retry, executeSearch } = useSearch(urlQuery, sortBy);
    const isLoading = status === 'loading';
    const isLoadingMore = status === 'loadingMore';
    const hasMore = results.length < total;
    const observer = useRef();
    const lastElementRef = useCallback(node => {
        if (isLoading || isLoadingMore) return;
        if (observer.current) observer.current.disconnect();
        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore && status !== 'loadingMore') {
                executeSearch(urlQuery, currentPage + 1, sortBy);
            }
        });
        if (node) observer.current.observe(node);
    }, [isLoading, isLoadingMore, hasMore, urlQuery, currentPage, sortBy, executeSearch, status]);
    const debounceTimeout = useRef(null);
    const handleNavigate = useCallback((query) => {
        const trimmedQuery = query.trim();
        if (trimmedQuery.length >= 2 && urlQuery.toLowerCase() !== trimmedQuery.toLowerCase()) {
            navigate(`/search?q=${encodeURIComponent(trimmedQuery)}`);
        }
    }, [navigate, urlQuery]);
    const handleSearchChange = (e) => {
        const query = e.target.value;
        setSearchQuery(query);
        if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
        if (query.trim().length < 2) { setSuggestions([]); setIsSuggestionsOpen(false); return; }
        debounceTimeout.current = setTimeout(async () => {
            try {
                const data = await getSearchSuggestions(query);
                setSuggestions(data || []); setIsSuggestionsOpen(data && data.length > 0);
            } catch (error) { console.error("Failed suggestions:", error); setSuggestions([]); setIsSuggestionsOpen(false); }
        }, 300);
    };
    const handleSuggestionClick = (suggestionName) => {
        setSearchQuery(suggestionName); setSuggestions([]); setIsSuggestionsOpen(false);
        handleNavigate(suggestionName);
    };
    const resetSearch = () => { setSearchQuery(''); setSuggestions([]); setIsSuggestionsOpen(false); navigate('/search'); };
    const handleScroll = () => setShowScrollTop(window.scrollY > 300);
    const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

    useEffect(() => { setSearchQuery(urlQuery); }, [urlQuery]);
    useEffect(() => { executeSearch(urlQuery, 1, sortBy); }, [sortBy, urlQuery, executeSearch]);
    useEffect(() => { window.addEventListener('scroll', handleScroll); return () => window.removeEventListener('scroll', handleScroll); }, []);

    return (
        <motion.div className="min-h-screen bg-gray-50 font-sans py-12" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="container mx-auto px-4">
                {/* Search Bar */}
                <motion.div className="mb-10" initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
                    <form onSubmit={(e) => { e.preventDefault(); handleNavigate(searchQuery); setIsSuggestionsOpen(false); }} className="max-w-2xl mx-auto relative">
                        <div className="relative flex items-center">
                            <input
                                type="text" value={searchQuery} onChange={handleSearchChange}
                                onBlur={() => setTimeout(() => setIsSuggestionsOpen(false), 150)}
                                onFocus={() => { if (searchQuery.trim().length >= 2 && suggestions.length > 0) setIsSuggestionsOpen(true); }}
                                placeholder="Search for cities, landmarks..."
                                className="w-full p-4 pl-6 pr-20 text-lg bg-white border-2 border-gray-200 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 text-gray-900 placeholder-gray-500"
                                aria-label="Search input" autoComplete="off"
                            />
                            {searchQuery && (<button type="button" onClick={resetSearch} className="absolute right-[4.5rem] top-1/2 -translate-y-1/2 p-2 text-gray-400 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-400 rounded-full" aria-label="Clear search"> <XMarkIcon className="h-6 w-6" /> </button>)}
                            <button
                                type="submit"
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                                aria-label="Search" disabled={isLoading}
                            >
                                {isLoading ? ( <svg className="animate-spin h-6 w-6 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"> <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle> <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path> </svg> ) : ( <MagnifyingGlassIcon className="h-6 w-6" /> )}
                            </button>
                        </div>
                        {/* Suggestions Dropdown */}
                        <AnimatePresence>
                            {/* --- ✨ THE FIX (ITEM 2) --- */}
                            {/* Added z-40 to ensure it's above cards (z-20) but below navbar (z-50) */}
                            {isSuggestionsOpen && suggestions.length > 0 && (
                                <motion.ul className="absolute z-40 w-full bg-white border border-gray-200 rounded-2xl shadow-lg mt-2 max-h-60 overflow-y-auto" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                                    {suggestions.map((suggestion, index) => (
                                        <li key={`${suggestion.name}-${index}`} className="p-3 hover:bg-gray-100 cursor-pointer text-gray-800 text-sm first:rounded-t-2xl last:rounded-b-2xl" onMouseDown={() => handleSuggestionClick(suggestion.name)}>
                                            {suggestion.name} {suggestion.destination && `(${suggestion.destination})`}
                                        </li>
                                    ))}
                                </motion.ul>
                            )}
                        </AnimatePresence>
                    </form>
                </motion.div>

                {/* Sort Dropdown */}
                {results.length > 0 && !isLoading && (
                    <motion.div className="flex justify-end mb-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                        <select
                            value={sortBy} onChange={(e) => setSortBy(e.target.value)}
                            className="p-2 border border-gray-300 rounded-lg bg-white text-gray-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-blue-500 text-sm"
                            aria-label="Sort by"
                        >
                            <option value="searchScore">Sort by Relevance</option>
                            <option value="rating">Sort by Rating</option>
                            <option value="reviews">Sort by Reviews</option>
                        </select>
                    </motion.div>
                )}

                {/* Results Grid / Loading / Error States */}
                <AnimatePresence mode="wait">
                    {isLoading && (
                        <motion.div key="loading" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                            {[...Array(6)].map((_, i) => <SkeletonCard key={i} />)}
                        </motion.div>
                    )}
                    {status === 'error' && (
                        <ErrorDisplay key="error" message={error} onRetry={retry} />
                    )}
                    {status === 'idle' && (
                        <EmptyState searchQuery={urlQuery} />
                    )}
                    {status === 'success' && (
                        <motion.div key="results">
                            {results.length > 0 ? (
                                <motion.div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8" variants={{ show: { transition: { staggerChildren: 0.07 } } }} initial="hidden" animate="show">
                                    {results.map((place, index) => {
                                        const placeId = place._id || place.xid;
                                        return (
                                            <motion.div key={placeId} variants={{ hidden: { y: 20, opacity: 0 }, show: { y: 0, opacity: 1 } }} ref={index === results.length - 1 ? lastElementRef : null}>
                                                {/* --- ✨ THE FIX (ITEM 4) --- */}
                                                {/* Pass the sortBy prop to the PlaceCard */}
                                                <PlaceCard place={place} sortBy={sortBy} />
                                            </motion.div>
                                        );
                                    })}
                                </motion.div>
                            ) : ( <EmptyState searchQuery={urlQuery} /> )}
                            {isLoadingMore && (
                                <div className="text-center mt-8 text-gray-600 flex justify-center items-center">
                                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"> <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle> <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path> </svg>
                                    <span>Loading more...</span>
                                </div>
                            )}
                            {!hasMore && results.length > 0 && !isLoadingMore && ( <div className="text-center mt-12 text-gray-500 text-sm">You've reached the end!</div> )}
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Scroll Top Button */}
                <AnimatePresence>
                    {showScrollTop && (
                        <motion.button onClick={scrollToTop} className="fixed bottom-8 right-8 z-50 bg-blue-600 text-white p-3 rounded-full shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} aria-label="Scroll to top">
                            <ChevronUpIcon className="h-6 w-6" />
                        </motion.button>
                    )}
                </AnimatePresence>
            </div>
        </motion.div>
    );
};

export default SearchResultsPage;