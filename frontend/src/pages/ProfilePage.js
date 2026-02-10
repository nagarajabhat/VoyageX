import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Navigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  PencilSquareIcon, CheckIcon, XMarkIcon, EnvelopeIcon, GlobeAltIcon, MapPinIcon,
  KeyIcon, CameraIcon, ArrowUturnLeftIcon, UserIcon, LockClosedIcon, ExclamationTriangleIcon
} from '@heroicons/react/24/solid';
import { EyeIcon, EyeSlashIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';
import { changePassword } from '../api/auth';
import API from '../api/api';

// --- Reusable Components ---

const ProfileInput = ({ id, type = "text", placeholder, value, onChange, icon: Icon, error, required = false, rows, children }) => (
  <div>
    <div className="relative">
      <div className={`pointer-events-none absolute left-0 flex items-center pl-4 ${rows ? 'top-3.5' : 'inset-y-0'}`}>
        <Icon className="h-5 w-5 text-gray-400" aria-hidden="true" />
      </div>
      {rows ? (
        <textarea id={id} placeholder={placeholder} value={value} onChange={onChange} rows={rows} className={`w-full pl-11 pr-4 py-3 bg-gray-800/50 border ${error ? 'border-red-500' : 'border-gray-600'} rounded-lg transition focus:outline-none focus:ring-2 focus:ring-blue-500 text-white`} required={required} />
      ) : (
        <input id={id} type={type} placeholder={placeholder} value={value} onChange={onChange} className={`w-full pl-11 pr-4 py-2 bg-gray-800/50 border ${error ? 'border-red-500' : 'border-gray-600'} rounded-lg h-12 transition focus:outline-none focus:ring-2 focus:ring-blue-500 text-white`} required={required} />
      )}
      {children}
    </div>
    {error && <p className="mt-1 text-sm text-red-400">{error}</p>}
  </div>
);

const PasswordChangeForm = ({ onSuccess, onCancel, passwordRequirementLabels }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [confirmPasswordError, setConfirmPasswordError] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [passwordCriteria, setPasswordCriteria] = useState({ length: false, uppercase: false, number: false, specialChar: false });

  useEffect(() => {
    setPasswordCriteria({ length: /.{8,}/.test(newPassword), uppercase: /[A-Z]/.test(newPassword), number: /[0-9]/.test(newPassword), specialChar: /[^A-Za-z0-9]/.test(newPassword) });
  }, [newPassword]);
  useEffect(() => { setConfirmPasswordError(confirmNewPassword && newPassword !== confirmNewPassword ? 'New passwords do not match' : '') }, [newPassword, confirmNewPassword]);

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (!currentPassword || !newPassword || !confirmNewPassword) { setPasswordError('Please fill in all password fields'); return; }
    if (confirmPasswordError) { setPasswordError(confirmPasswordError); return; }
    if (!Object.values(passwordCriteria).every(Boolean)) { setPasswordError('New password does not meet all requirements'); return; }
    setIsUpdating(true);
    try {
      const response = await changePassword({ currentPassword, newPassword });
      onSuccess(response.msg || 'Password updated successfully');
    } catch (err) {
      setPasswordError(err.message || 'Failed to update password');
    } finally {
      setIsUpdating(false);
    }
  };
  const isNewPasswordValid = Object.values(passwordCriteria).every(Boolean);

  return (
    <motion.div className="p-4 bg-gray-800/40 rounded-lg space-y-4 mt-4" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3 }}>
      <h3 className="font-semibold text-center text-gray-200">Change Password</h3>
      {passwordError && <p className="text-red-400 text-sm text-center">{passwordError}</p>}
      <ProfileInput id="current-password" type={showCurrentPassword ? "text" : "password"} placeholder="Current Password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} icon={LockClosedIcon} required>
        <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white" onClick={() => setShowCurrentPassword(!showCurrentPassword)}>{showCurrentPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}</button>
      </ProfileInput>
      <ProfileInput id="new-password" type={showNewPassword ? "text" : "password"} placeholder="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} icon={LockClosedIcon} error={newPassword && !isNewPasswordValid} required>
        <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white" onClick={() => setShowNewPassword(!showNewPassword)}>{showNewPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}</button>
      </ProfileInput>
      {newPassword && (<div className="text-xs space-y-1 pl-1 text-gray-400" id="password-requirements">{Object.entries(passwordCriteria).map(([key, value]) => (<p key={key} className={`flex items-center ${value ? 'text-green-400' : 'text-gray-500'}`}>{value ? <CheckCircleIcon className="h-4 w-4 mr-2" /> : <XCircleIcon className="h-4 w-4 mr-2" />}{passwordRequirementLabels[key]}</p>))}</div>)}
      <ProfileInput id="confirm-new-password" type={showNewPassword ? "text" : "password"} placeholder="Confirm New Password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} icon={LockClosedIcon} error={confirmPasswordError} required />
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onCancel} className="py-2 px-4 rounded-lg font-medium text-gray-300 bg-gray-700/60 hover:bg-gray-700/90 transition">Cancel</button>
        <button type="button" onClick={handlePasswordChangeSubmit} className="py-2 px-4 rounded-lg font-medium text-white bg-blue-600 disabled:bg-gray-500 hover:bg-blue-700 flex items-center justify-center w-40 transition" disabled={!isNewPasswordValid || !!confirmPasswordError || isUpdating}>{isUpdating ? <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> : "Update Password"}</button>
      </div>
    </motion.div>
  );
};

const ViewProfile = ({ user, handleEditProfile }) => (
    <div className="space-y-6">
        <div className="p-4 bg-black/20 rounded-lg flex items-center text-gray-300">
            <EnvelopeIcon className="h-5 w-5 mr-4 text-blue-400 shrink-0" />
            <span className="font-semibold mr-2 text-gray-400">Email:</span>
            <span className="truncate">{user.email}</span>
        </div>
        <div className="grid grid-cols-2 gap-4 text-center p-4 bg-black/20 rounded-lg">
            <div className="text-center">
                <GlobeAltIcon className="h-8 w-8 mx-auto text-blue-400 mb-2" />
                <p className="text-2xl font-bold text-white">{user.countriesVisited}</p>
                <p className="text-sm text-gray-400">Countries Visited</p>
            </div>
            <div className="text-center">
                <MapPinIcon className="h-8 w-8 mx-auto text-blue-400 mb-2" />
                <p className="text-2xl font-bold text-white">{user.totalTrips}</p>
                <p className="text-sm text-gray-400">Total Trips</p>
            </div>
        </div>
        <motion.button onClick={handleEditProfile} className="w-full py-3 bg-blue-600 text-white font-semibold rounded-lg shadow-md hover:bg-blue-700 flex items-center justify-center gap-2 transition" whileHover={{ y: -2 }} whileTap={{ scale: 0.98 }}>
            <PencilSquareIcon className="h-5 w-5" />
            Edit Profile
        </motion.button>
    </div>
);

const EditProfile = ({ formData, setFormData, errors, setErrors, handleProfileSubmit, handleProfileCancel, isSaving, passwordRequirementLabels, onPasswordSuccess }) => {
    const [isChangingPassword, setIsChangingPassword] = useState(false);

    const handlePasswordUpdateSuccess = useCallback((message) => {
        setIsChangingPassword(false);
        onPasswordSuccess(message);
    }, [onPasswordSuccess]);

    const handleStatsChange = useCallback((e, field) => {
        const value = e.target.value;
        const numValue = parseInt(value, 10);
        if (value === '' || (!isNaN(numValue) && numValue >= 0)) {
            setFormData(prev => ({ ...prev, [field]: value === '' ? '' : numValue }));
            setErrors(prev => ({ ...prev, stats: null }));
        } else {
            setErrors(prev => ({ ...prev, stats: 'Stats must be positive numbers' }));
        }
    }, [setFormData, setErrors]);

    return (
        <form onSubmit={handleProfileSubmit}>
            <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm font-medium text-gray-300 mb-1 block">Countries Visited</label>
                        <ProfileInput id="countriesVisited" type="number" value={formData.countriesVisited} onChange={(e) => handleStatsChange(e, 'countriesVisited')} icon={GlobeAltIcon} error={errors.stats} />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-gray-300 mb-1 block">Total Trips</label>
                        <ProfileInput id="totalTrips" type="number" value={formData.totalTrips} onChange={(e) => handleStatsChange(e, 'totalTrips')} icon={MapPinIcon} error={errors.stats} />
                    </div>
                </div>
                <div>
                    <motion.button type="button" onClick={() => setIsChangingPassword(p => !p)} className="w-full py-2.5 px-4 rounded-lg font-medium text-gray-200 bg-gray-700/60 hover:bg-gray-700/90 flex items-center justify-center gap-2 transition" whileHover={{ y: -1 }}>
                        <KeyIcon className="h-5 w-5" /> Change Password
                    </motion.button>
                    <AnimatePresence>
                        {isChangingPassword && <PasswordChangeForm onSuccess={handlePasswordUpdateSuccess} onCancel={() => setIsChangingPassword(false)} passwordRequirementLabels={passwordRequirementLabels} />}
                    </AnimatePresence>
                </div>
                <div className="flex justify-end gap-3 border-t border-gray-700 pt-5">
                    <motion.button type="button" onClick={handleProfileCancel} className="p-3 rounded-lg font-semibold text-gray-300 bg-gray-700/60 hover:bg-gray-700/90 transition" whileHover={{ y: -1 }} aria-label="Cancel edit">
                        <ArrowUturnLeftIcon className="h-5 w-5" />
                    </motion.button>
                    <motion.button type="submit" className="flex-grow py-3 bg-green-600 text-white font-semibold rounded-lg shadow-md hover:bg-green-700 flex items-center justify-center gap-2 transition disabled:bg-gray-500 disabled:cursor-not-allowed" whileHover={{ y: -2 }} disabled={Object.values(errors).some(Boolean) || isSaving}>
                        {isSaving ? <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg> : <><CheckIcon className="h-5 w-5" /> Save Changes</>}
                    </motion.button>
                </div>
            </div>
        </form>
    );
};

const ProfilePage = () => {
  const { user, login, logout, isLoading } = useAuth();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const [formData, setFormData] = useState({ name: '', bio: '', countriesVisited: 0, totalTrips: 0 });
  const [errors, setErrors] = useState({ name: null, bio: null, stats: null });
  const [isDirty, setIsDirty] = useState(false);

  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [uploadError, setUploadError] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [isViewingPhoto, setIsViewingPhoto] = useState(false);
  const [showUnsavedConfirm, setShowUnsavedConfirm] = useState(false);
  
  const fileInputRef = useRef(null);
  const logoutCancelRef = useRef(null);
  const photoCloseRef = useRef(null);

  const passwordRequirementLabels = {
    length: 'At least 8 characters',
    uppercase: 'Contains an uppercase letter',
    number: 'Contains a number',
    specialChar: 'Contains a special character',
  };

  useEffect(() => {
    if (user) {
        const userData = {
            name: user.name || '',
            bio: user.bio || '',
            countriesVisited: user.countriesVisited || 0,
            totalTrips: user.totalTrips || 0,
        };
        setFormData(userData);
        const backendUrl = 'http://localhost:5000';
        setPhotoPreview(user.profilePhoto ? `${backendUrl}${user.profilePhoto}` : '');
    }
  }, [user]);

  useEffect(() => {
    if (user) {
        const isModified = formData.name !== (user.name || '') ||
                           formData.bio !== (user.bio || '') ||
                           Number(formData.countriesVisited) !== (user.countriesVisited || 0) ||
                           Number(formData.totalTrips) !== (user.totalTrips || 0) ||
                           !!photoFile;
        setIsDirty(isModified);
    }
  }, [formData, user, photoFile]);

  const handleFileChange = useCallback((e) => {
    const file = e.target.files[0];
    setUploadError(null);
    if (!file) return;
    const validTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (!validTypes.includes(file.type)) { setUploadError('Please upload a valid image (JPEG, PNG, or GIF)'); return; }
    if (file.size > 5 * 1024 * 1024) { setUploadError('Image size must be less than 5MB'); return; }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  }, []);

  const handleProfileSubmit = useCallback(async (e) => {
    e.preventDefault();
    if (Object.values(errors).some(Boolean)) return;
    
    setIsSaving(true);
    try {
      const formPayload = new FormData();
      formPayload.append('name', formData.name);
      formPayload.append('bio', formData.bio);
      formPayload.append('countriesVisited', formData.countriesVisited);
      formPayload.append('totalTrips', formData.totalTrips);
      if (photoFile) formPayload.append('profilePhoto', photoFile);

      const response = await API.put('/profile', formPayload, { headers: { 'Content-Type': 'multipart/form-data' } });
      const { user: updatedUser, message } = response.data;
      login(updatedUser, localStorage.getItem('token'));
      setIsEditingProfile(false);
      setPhotoFile(null);
      setSuccessMessage(message || 'Profile updated successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setErrors(prev => ({ ...prev, bio: err.response?.data?.msg || 'Server error during update' }));
    } finally {
      setIsSaving(false);
    }
  }, [formData, errors, photoFile, login]);
  
  const handleProfileCancel = useCallback(() => {
    if (isDirty) {
        setShowUnsavedConfirm(true);
    } else {
        setIsEditingProfile(false);
    }
  }, [isDirty]);
  
  const confirmCancel = () => {
    setIsEditingProfile(false);
    setShowUnsavedConfirm(false);
    if (user) {
        setFormData({ name: user.name || '', bio: user.bio || '', countriesVisited: user.countriesVisited || 0, totalTrips: user.totalTrips || 0 });
        const backendUrl = 'http://localhost:5000';
        setPhotoPreview(user.profilePhoto ? `${backendUrl}${user.profilePhoto}` : '');
        setPhotoFile(null);
    }
    setErrors({ name: null, bio: null, stats: null });
  };

  const handlePasswordSuccess = (message) => {
      setSuccessMessage(message);
      setTimeout(() => setSuccessMessage(''), 4000);
  };

  if (isLoading) { return <div className="min-h-screen font-sans flex items-center justify-center bg-gray-900"><p className="text-lg text-gray-400">Loading profile...</p></div>; }
  if (!user) { return <Navigate to="/login" replace />; }

  return (
    <div className="min-h-screen w-full font-sans bg-gray-900 p-4 sm:p-6 md:p-8 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-tr from-gray-900 via-blue-900/40 to-gray-900 animate-[gradient_15s_ease_infinite]"></div>
      <div className="flex justify-center items-center min-h-full relative z-10">
        <motion.div className="w-full max-w-2xl bg-gray-900/60 backdrop-blur-2xl rounded-2xl shadow-2xl p-6 sm:p-8 border border-white/10" initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.5, ease: 'easeOut' }}>
            <AnimatePresence>{successMessage && <motion.div className="absolute top-5 right-5 z-20 w-auto px-4 py-2 bg-green-500/90 text-white rounded-lg flex items-center text-sm shadow-lg" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}><CheckCircleIcon className="h-5 w-5 mr-2 shrink-0" />{successMessage}</motion.div>}</AnimatePresence>
            <div className="relative">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                    <div className="relative group shrink-0">
                        <div className="absolute -inset-1.5 bg-gradient-to-r from-blue-600 to-cyan-400 rounded-full opacity-0 group-hover:opacity-75 transition duration-500 blur-md"></div>
                        <img src={photoPreview || 'https://via.placeholder.com/150'} alt="Profile" className="relative w-32 h-32 sm:w-40 sm:h-40 rounded-full object-cover border-4 border-gray-700/80 shadow-lg cursor-pointer" onClick={() => setIsViewingPhoto(true)} />
                        {isEditingProfile && (<><input type="file" accept="image/jpeg,image/png,image/gif" onChange={handleFileChange} className="hidden" ref={fileInputRef} /><motion.button type="button" onClick={() => fileInputRef.current.click()} className="absolute bottom-1 right-1 bg-blue-600 text-white p-2.5 rounded-full shadow-md hover:bg-blue-700 transition" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}><CameraIcon className="h-5 w-5" /></motion.button></>)}
                        {uploadError && <p className="text-red-400 text-xs text-center mt-2">{uploadError}</p>}
                    </div>
                    <div className="text-center sm:text-left flex-1 mt-4 sm:mt-0">
                        {!isEditingProfile ? (<><h1 className="text-3xl sm:text-4xl font-bold text-white">{user.name}</h1><p className="text-gray-300 mt-2 break-words">{user.bio || 'No bio provided.'}</p></>) 
                        : (
                            <div className="space-y-4">
                                <ProfileInput id="name" placeholder="Your Name" value={formData.name} onChange={(e) => setFormData(p => ({...p, name: e.target.value}))} icon={UserIcon} error={errors.name} required />
                                <div>
                                    <ProfileInput id="bio" placeholder="Your Bio" value={formData.bio} onChange={(e) => setFormData(p => ({...p, bio: e.target.value}))} icon={PencilSquareIcon} error={errors.bio} rows={2} />
                                    <p className={`text-right text-sm mt-1 ${formData.bio.length > 150 ? 'text-red-400' : 'text-gray-400'}`}>{formData.bio.length} / 150</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            <hr className="my-6 border-gray-700" />
            {!isEditingProfile ? (<ViewProfile user={user} handleEditProfile={() => setIsEditingProfile(true)} />) 
            : (<EditProfile formData={formData} setFormData={setFormData} errors={errors} setErrors={setErrors} handleProfileSubmit={handleProfileSubmit} handleProfileCancel={handleProfileCancel} isSaving={isSaving} passwordRequirementLabels={passwordRequirementLabels} onPasswordSuccess={handlePasswordSuccess} />)}
            <div className="text-center mt-6"><button onClick={() => setShowLogoutConfirm(true)} className="text-sm text-gray-400 hover:text-red-500 transition">Log Out</button></div>
        </motion.div>
      </div>

      <AnimatePresence>
        {showUnsavedConfirm && (
            <motion.div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <motion.div className="bg-gray-800 border border-gray-700 rounded-lg p-8 shadow-xl w-full max-w-sm text-white" initial={{ scale: 0.9, y: -20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: -20 }}>
                    <h2 className="text-xl font-bold mb-4 flex items-center"><ExclamationTriangleIcon className="h-6 w-6 mr-3 text-yellow-400"/>Unsaved Changes</h2>
                    <p className="text-gray-300 mb-6">Are you sure you want to discard your changes?</p>
                    <div className="flex justify-end gap-4">
                        <button onClick={() => setShowUnsavedConfirm(false)} className="py-2 px-4 rounded-md font-medium text-gray-200 bg-gray-700/60 hover:bg-gray-700/90 transition">Keep Editing</button>
                        <button onClick={confirmCancel} className="py-2 px-4 rounded-md font-medium text-white bg-red-600 hover:bg-red-700 transition">Discard</button>
                    </div>
                </motion.div>
            </motion.div>
        )}
        {showLogoutConfirm && (
          <motion.div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="bg-gray-800 border border-gray-700 rounded-lg p-8 shadow-xl w-full max-w-sm text-white" initial={{ scale: 0.9, y: -20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: -20 }}>
              <h2 className="text-xl font-bold mb-4">Are you sure?</h2><p className="text-gray-300 mb-6">You will be logged out.</p>
              <div className="flex justify-end gap-4">
                <button ref={logoutCancelRef} onClick={() => setShowLogoutConfirm(false)} className="py-2 px-4 rounded-md font-medium text-gray-200 bg-gray-700/60 hover:bg-gray-700/90 transition">Cancel</button>
                <button onClick={() => { setShowLogoutConfirm(false); logout(); }} className="py-2 px-4 rounded-md font-medium text-white bg-red-600 hover:bg-red-700 transition">Log Out</button>
              </div>
            </motion.div>
          </motion.div>
        )}
        {isViewingPhoto && (
          <motion.div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 backdrop-blur-sm" onClick={() => setIsViewingPhoto(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.div className="relative p-4" onClick={(e) => e.stopPropagation()} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}>
              <img src={photoPreview} alt="Profile" className="max-w-[90vw] max-h-[80vh] rounded-lg shadow-2xl" />
              <button ref={photoCloseRef} onClick={() => setIsViewingPhoto(false)} className="absolute -top-3 -right-3 bg-white text-gray-800 rounded-full p-1.5 shadow-lg hover:bg-gray-200 transition" aria-label="Close image view"><XMarkIcon className="h-7 w-7" /></button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProfilePage;