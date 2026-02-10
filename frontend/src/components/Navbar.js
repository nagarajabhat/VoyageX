import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HomeIcon,
  MagnifyingGlassIcon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
  UserPlusIcon,
  KeyIcon,
  BriefcaseIcon,
  // --- ✨ NEW ICON IMPORT ---
  HeartIcon,
  ShieldCheckIcon
} from '@heroicons/react/24/outline';

// NavIconLink: Icon with tooltip for navigation
const NavIconLink = ({ to, label, children }) => (
  <Link
    to={to}
    className="relative group flex flex-col items-center justify-center text-slate-600 hover:text-voyage-blue transition-colors mx-2"
    style={{ minWidth: 48 }}
  >
    <span
      className="absolute left-1/2 -translate-x-1/2 mt-1.5 px-4 py-2 rounded-xl bg-gray-700/60 text-white text-base font-semibold opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 z-50 whitespace-nowrap shadow-2xl backdrop-blur-md"
      style={{ top: '100%' }}
    >
      <span className="inline-block drop-shadow-lg tracking-wide" style={{letterSpacing:'0.04em'}}>{label}</span>
    </span>
    {children}
  </Link>
);

// NavIconButton: Icon button with tooltip
const NavIconButton = ({ onClick, label, children }) => (
  <button
    onClick={onClick}
    className="relative group flex flex-col items-center justify-center text-slate-600 hover:text-voyage-blue transition-colors mx-2"
    style={{ minWidth: 48 }}
  >
     <span
      className="absolute left-1/2 -translate-x-1/2 mt-1.5 px-4 py-2 rounded-xl bg-gray-700/60 text-white text-base font-semibold opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 z-50 whitespace-nowrap shadow-2xl backdrop-blur-md"
      style={{ top: '100%' }}
    >
       <span className="inline-block drop-shadow-lg tracking-wide" style={{letterSpacing:'0.04em'}}>{label}</span>
    </span>
    {children}
  </button>
);


const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

   const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/');
  };

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-blue-600 flex items-center gap-2">
          <img src="/logo512.png" alt="VoyageX Logo" className="h-8 w-8"/>
          VoyageX
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center justify-center">
          <NavIconLink to="/" label="Home"> <HomeIcon className="h-7 w-7" /> </NavIconLink>
          <NavIconLink to="/search" label="Search"> <MagnifyingGlassIcon className="h-7 w-7" /> </NavIconLink>
          <NavIconLink to="/admin/login" label="Admin"> <ShieldCheckIcon className="h-7 w-7" /> </NavIconLink>

          {user ? ( 
            // User Logged In
            <>
              {/* --- ✨ ADMIN DASHBOARD LINK --- */}
              {user.isAdmin && (
                <NavIconLink to="/admin/dashboard" label="Dashboard"> <ShieldCheckIcon className="h-7 w-7" /> </NavIconLink>
              )}
              {/* --- ✨ NEW WISHLIST LINK --- */}
              <NavIconLink to="/my-wishlist" label="My Wishlist"> <HeartIcon className="h-7 w-7" /> </NavIconLink>
              <NavIconLink to="/my-bookings" label="My Bookings"> <BriefcaseIcon className="h-7 w-7" /> </NavIconLink>
              <NavIconLink to="/profile" label="Profile"> <UserCircleIcon className="h-7 w-7" /> </NavIconLink>
              <NavIconButton onClick={handleLogout} label="Logout"> <ArrowRightOnRectangleIcon className="h-7 w-7" /> </NavIconButton>
            </>
          ) : (
            // User Logged Out
            <>
              <NavIconLink to="/login" label="Login"> <KeyIcon className="h-7 w-7" /> </NavIconLink>
              <NavIconLink to="/signup" label="Sign Up"> <UserPlusIcon className="h-7 w-7" /> </NavIconLink>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <div className="md:hidden">
          <button onClick={() => setMenuOpen(!menuOpen)} className="text-gray-700 hover:text-blue-600 focus:outline-none" >
            {menuOpen ? ( <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg> )
                      : ( <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg> )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="md:hidden bg-white px-4 pb-4 pt-2 space-y-1 border-t overflow-hidden" >
            <Link to="/" onClick={() => setMenuOpen(false)} className="block text-slate-700 hover:bg-blue-50 hover:text-blue-600 rounded px-3 py-2 transition-colors font-medium"> Home </Link>
            <Link to="/search" onClick={() => setMenuOpen(false)} className="block text-slate-700 hover:bg-blue-50 hover:text-blue-600 rounded px-3 py-2 transition-colors font-medium"> Search Destinations </Link>
            <Link to="/admin/login" onClick={() => setMenuOpen(false)} className="block text-slate-700 hover:bg-purple-50 hover:text-purple-600 rounded px-3 py-2 transition-colors font-medium"> Admin Portal </Link>
            {user ? (
              // User Logged In (Mobile)
              <>
                {/* --- ✨ ADMIN DASHBOARD LINK (MOBILE) --- */}
                {user.isAdmin && (
                  <Link to="/admin/dashboard" onClick={() => setMenuOpen(false)} className="block text-slate-700 hover:bg-purple-50 hover:text-purple-600 rounded px-3 py-2 transition-colors font-medium"> Admin Dashboard </Link>
                )}
                {/* --- ✨ NEW WISHLIST LINK (MOBILE) --- */}
                <Link to="/my-wishlist" onClick={() => setMenuOpen(false)} className="block text-slate-700 hover:bg-blue-50 hover:text-blue-600 rounded px-3 py-2 transition-colors font-medium"> My Wishlist </Link>
                <Link to="/my-bookings" onClick={() => setMenuOpen(false)} className="block text-slate-700 hover:bg-blue-50 hover:text-blue-600 rounded px-3 py-2 transition-colors font-medium"> My Bookings </Link>
                <Link to="/profile" onClick={() => setMenuOpen(false)} className="block text-slate-700 hover:bg-blue-50 hover:text-blue-600 rounded px-3 py-2 transition-colors font-medium"> My Profile </Link>
                <button onClick={handleLogout} className="block w-full text-left text-red-600 hover:bg-red-50 rounded px-3 py-2 transition-colors font-medium"> Logout </button>
              </>
            ) : (
              // User Logged Out (Mobile)
              <>
                <Link to="/login" onClick={() => setMenuOpen(false)} className="block text-slate-700 hover:bg-blue-50 hover:text-blue-600 rounded px-3 py-2 transition-colors font-medium"> Login </Link>
                <Link to="/signup" onClick={() => setMenuOpen(false)} className="block text-slate-700 hover:bg-blue-50 hover:text-blue-600 rounded px-3 py-2 transition-colors font-medium"> Sign Up </Link>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;