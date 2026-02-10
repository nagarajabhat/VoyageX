import React from 'react';

const LoadingSkeleton = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[...Array(6)].map((_, i) => (
        <div key={i} className="relative bg-white p-4 rounded-xl shadow-md overflow-hidden">
          <div className="h-48 rounded-lg bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer" style={{animation: 'shimmer 1.5s infinite linear'}}></div>
          <div className="mt-4 h-6 w-3/4 rounded bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer" style={{animation: 'shimmer 1.5s infinite linear'}}></div>
          <div className="mt-2 h-4 w-1/2 rounded bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer" style={{animation: 'shimmer 1.5s infinite linear'}}></div>
          <style>{`
            @keyframes shimmer {
              0% { background-position: -400px 0; }
              100% { background-position: 400px 0; }
            }
          `}</style>
        </div>
      ))}
    </div>
  );
};

export default LoadingSkeleton;