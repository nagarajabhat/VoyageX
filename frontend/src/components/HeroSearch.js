import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';

const HeroSearch = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSearch} className="relative">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for destinations, cities, or attractions..."
            className="w-full px-6 py-4 text-lg text-gray-800 bg-white/90 backdrop-blur-sm border-2 border-white/50 rounded-2xl shadow-xl focus:outline-none focus:ring-4 focus:ring-voyage-blue/30 focus:border-voyage-blue transition-all duration-300 pr-16"
          />
          <button
            type="submit"
            className="absolute right-2 top-1/2 -translate-y-1/2 bg-voyage-blue text-white p-3 rounded-xl hover:bg-blue-700 transition-colors duration-300 shadow-lg"
          >
            <MagnifyingGlassIcon className="h-6 w-6" />
          </button>
        </div>
      </form>
      
      {/* Popular searches in English */}
      <div className="mt-4 flex flex-wrap gap-2 justify-center">
        <span className="text-white/80 text-sm">Popular:</span>
        {['Tokyo', 'Paris', 'London', 'New York', 'Dubai'].map((city) => (
          <button
            key={city}
            onClick={() => navigate(`/search?q=${encodeURIComponent(city)}`)}
            className="text-white/90 text-sm hover:text-white underline transition-colors"
          >
            {city}
          </button>
        ))}
      </div>
    </div>
  );
};

export default HeroSearch;