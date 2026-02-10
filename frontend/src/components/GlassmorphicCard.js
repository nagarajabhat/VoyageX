import React from 'react';

const GlassmorphicCard = ({ children, className }) => {
  return (
    <div className={`bg-gradient-to-br from-pink-50 via-yellow-50 to-orange-100/80 backdrop-blur-xl rounded-2xl border border-pink-100 shadow-xl ${className}`}>
      {children}
    </div>
  );
};

export default GlassmorphicCard;