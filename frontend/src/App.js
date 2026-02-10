import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminSignupPage from './pages/AdminSignupPage';
import AdminDashboard from './pages/AdminDashboard';
import SearchResultsPage from './pages/SearchResultsPage';
import PlaceDetailPage from './pages/PlaceDetailPage';
import ProfilePage from './pages/ProfilePage';
import MyBookingsPage from './pages/MyBookingsPage';
// --- ✨ NEW WISHLIST PAGE IMPORT ---
import MyWishlistPage from './pages/MyWishlistPage';
// --- ✨ NEW TOUR PACKAGE DETAIL PAGE IMPORT ---
import TourPackageDetailPage from './pages/TourPackageDetailPage';
import { AuthProvider } from './context/AuthContext';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-slate-50 flex flex-col">
          <Navbar />
          <main className="flex-grow">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route path="/admin/signup" element={<AdminSignupPage />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/search" element={<SearchResultsPage />} />
              <Route path="/place/:id" element={<PlaceDetailPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/my-bookings" element={<MyBookingsPage />} />
              {/* --- ✨ NEW WISHLIST PAGE ROUTE --- */}
              <Route path="/my-wishlist" element={<MyWishlistPage />} />
              {/* --- ✨ NEW TOUR PACKAGE DETAIL PAGE ROUTE --- */}
              <Route path="/tour-package/:packageType/:packageId" element={<TourPackageDetailPage />} />
            </Routes>
          </main>
          {/* Footer */}
          <footer className="bg-white/80 border-t border-slate-200 mt-16 py-8 px-4 text-center shadow-inner">
            <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="text-lg font-bold text-voyage-blue flex items-center gap-2">
                <img src="/logo192.png" alt="VoyageX Logo" className="h-8 w-8" /> VoyageX
              </div>
              <div className="flex gap-4 text-slate-600 justify-center">
                <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" className="hover:text-blue-600 transition-colors">Facebook</a>
                <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" className="hover:text-pink-500 transition-colors">Instagram</a>
                <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-sky-500 transition-colors">Twitter</a>
              </div>
              <div className="text-slate-500 text-sm">
                &copy; {new Date().getFullYear()} VoyageX. All rights reserved.<br />
                <span>Contact: <a href="mailto:info@voyagex.com" className="underline hover:text-voyage-blue">info@voyagex.com</a></span>
              </div>
            </div>
          </footer>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;