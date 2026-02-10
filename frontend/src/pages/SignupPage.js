import React, { useState, useContext, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";
import { registerUser } from "../api/auth";
import { UserIcon, EnvelopeIcon, LockClosedIcon, EyeIcon, EyeSlashIcon, CheckCircleIcon, XCircleIcon } from "@heroicons/react/24/solid";
import { motion } from "framer-motion";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nameRegex = /^.{3,}$/; // Minimum 3 characters for name

const PASSWORD_REQUIREMENTS = {
  length: /.{8,}/,
  uppercase: /[A-Z]/,
  number: /[0-9]/,
  specialChar: /[^A-Za-z0-9]/,
};

const SignupPage = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordCriteria, setPasswordCriteria] = useState({
    length: false,
    uppercase: false,
    number: false,
    specialChar: false,
  });

  const [error, setError] = useState(null);
  const [emailError, setEmailError] = useState(null);
  const [nameError, setNameError] = useState(null);
  const [confirmPasswordError, setConfirmPasswordError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  useEffect(() => {
    setPasswordCriteria({
      length: PASSWORD_REQUIREMENTS.length.test(password),
      uppercase: PASSWORD_REQUIREMENTS.uppercase.test(password),
      number: PASSWORD_REQUIREMENTS.number.test(password),
      specialChar: PASSWORD_REQUIREMENTS.specialChar.test(password),
    });
  }, [password]);

  useEffect(() => {
    setEmailError(email && !emailRegex.test(email) ? "Oops, please enter a valid email address." : null);
  }, [email]);

  useEffect(() => {
    setNameError(name && !nameRegex.test(name) ? "Your name should be at least 3 characters long." : null);
  }, [name]);

  useEffect(() => {
    setConfirmPasswordError(
      confirmPassword && password !== confirmPassword ? "Hmm, your passwords don't match yet." : null
    );
  }, [password, confirmPassword]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!nameRegex.test(name)) {
      setError("Please enter a name with at least 3 characters.");
      return;
    }

    if (!emailRegex.test(email)) {
      setError("Let's try a valid email address.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords need to match.");
      return;
    }

    const isPasswordValid = Object.values(passwordCriteria).every(Boolean);
    if (!isPasswordValid) {
      setError("Your password needs a few more things to be ready.");
      return;
    }

    setIsLoading(true);
    try {
      const data = await registerUser(name, email, password);
      if (data.token && data.user) {
        login(data.user, data.token);
        navigate("/");
      } else {
        throw new Error("Invalid response from server");
      }
    } catch (err) {
      setError(err.message || "Something went wrong. Please give it another try.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setError(null);
    setEmailError(null);
    setNameError(null);
    setConfirmPasswordError(null);
  };

  const isPasswordValid = Object.values(passwordCriteria).every(Boolean);

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Left Side - Image & Overlay */}
      <motion.div
        className="hidden md:block w-1/2 bg-cover bg-center relative"
        style={{ backgroundImage: "url('https://images.unsplash.com/photo-1473625247510-8ceb1760943f?q=80&w=2069&auto=format&fit=crop')" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
        <div className="absolute bottom-0 left-0 p-12 text-white">
          <motion.h1
            className="font-bold text-5xl leading-tight mb-4"
            style={{ textShadow: "0 2px 10px rgba(0,0,0,0.5)" }}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.7, type: "spring", stiffness: 100 }}
          >
            Start Your Journey.
          </motion.h1>
          <motion.p
            className="text-lg max-w-md text-gray-200"
            style={{ textShadow: "0 1px 5px rgba(0,0,0,0.5)" }}
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.5, duration: 0.7 }}
          >
            Create an account to begin planning and tracking your adventures across the globe.
          </motion.p>
        </div>
      </motion.div>

      {/* Right Side - Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-4 sm:p-8">
        <motion.div
          className="max-w-md w-full"
          initial={{ x: 50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
        >
          {/* Frosted Glass Form Container */}
          <div className="bg-white/90 backdrop-blur-xl p-8 rounded-2xl shadow-2xl border border-gray-200/80">
            <div className="text-center mb-8">
              {/* Logo Icon */}
              <svg className="mx-auto h-12 w-auto text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
              </svg>
              <h2 className="mt-4 text-3xl font-bold text-gray-900">Create an Account</h2>
              <p className="text-gray-600 mt-2">Join VoyageX today.</p>
            </div>

            {error && (
              <motion.div
                className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg flex items-center text-sm"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                aria-live="assertive"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 mr-2 shrink-0"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                {error}
              </motion.div>
            )}

            <form className="space-y-5" onSubmit={handleSubmit} aria-label="Sign up form">
              {/* Name Input */}
              <div>
                <label htmlFor="name" className="sr-only">
                  Full Name
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 sm:pl-4">
                    <UserIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                  </div>
                  <input
                    id="name"
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full pl-12 pr-4 py-3 bg-white/50 border-2 ${
                      nameError ? "border-red-400" : "border-gray-200/80"
                    } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition h-12`}
                    required
                    aria-invalid={nameError ? "true" : "false"}
                    aria-describedby={nameError ? "name-error" : undefined}
                  />
                </div>
                {nameError && (
                  <p id="name-error" className="mt-2 text-sm text-red-600" role="alert">
                    {nameError}
                  </p>
                )}
              </div>

              {/* Email Input */}
              <div>
                <label htmlFor="email" className="sr-only">
                  Email Address
                </label>
                <div className="relative">
                   <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 sm:pl-4">
                      <EnvelopeIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                   </div>
                  <input
                    id="email"
                    type="email"
                    placeholder="Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full pl-12 pr-4 py-3 bg-white/50 border-2 ${
                      emailError ? "border-red-400" : "border-gray-200/80"
                    } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition h-12`}
                    required
                    aria-invalid={emailError ? "true" : "false"}
                    aria-describedby={emailError ? "email-error" : undefined}
                  />
                </div>
                {emailError && (
                  <p id="email-error" className="mt-2 text-sm text-red-600" role="alert">
                    {emailError}
                  </p>
                )}
              </div>

              {/* Password Input & Requirements */}
              <div>
                <label htmlFor="password" className="sr-only">
                  Password
                </label>
                <div className="relative">
                   <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 sm:pl-4">
                      <LockClosedIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                   </div>
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full pl-12 pr-12 py-3 bg-white/50 border-2 ${
                      password && !isPasswordValid ? "border-red-400" : "border-gray-200/80"
                    } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition h-12`}
                    required
                    aria-invalid={password && !isPasswordValid ? "true" : "false"}
                    aria-describedby="password-requirements"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 sm:pr-4 text-gray-500 hover:text-gray-700 transition-colors duration-200"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                </div>
                
                {password && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-1.5 pl-1 text-sm pt-3"
                    id="password-requirements"
                  >
                    <p className={`flex items-center ${passwordCriteria.length ? "text-green-600" : "text-gray-500"}`}>
                      <span className="w-5">{passwordCriteria.length ? <CheckCircleIcon className="h-4 w-4" /> : <XCircleIcon className="h-4 w-4" />}</span>At least 8 characters
                    </p>
                    <p className={`flex items-center ${passwordCriteria.uppercase ? "text-green-600" : "text-gray-500"}`}>
                      <span className="w-5">{passwordCriteria.uppercase ? <CheckCircleIcon className="h-4 w-4" /> : <XCircleIcon className="h-4 w-4" />}</span>Contains an uppercase letter
                    </p>
                    <p className={`flex items-center ${passwordCriteria.number ? "text-green-600" : "text-gray-500"}`}>
                      <span className="w-5">{passwordCriteria.number ? <CheckCircleIcon className="h-4 w-4" /> : <XCircleIcon className="h-4 w-4" />}</span>Contains a number
                    </p>
                    <p className={`flex items-center ${passwordCriteria.specialChar ? "text-green-600" : "text-gray-500"}`}>
                      <span className="w-5">{passwordCriteria.specialChar ? <CheckCircleIcon className="h-4 w-4" /> : <XCircleIcon className="h-4 w-4" />}</span>Contains a special character
                    </p>
                  </motion.div>
                )}
              </div>

              {/* Confirm Password Input */}
              <div>
                <label htmlFor="confirm-password" className="sr-only">
                  Confirm Password
                </label>
                <div className="relative">
                  <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 sm:pl-4">
                    <LockClosedIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                  </div>
                  <input
                    id="confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full pl-12 pr-12 py-3 bg-white/50 border-2 ${
                      confirmPasswordError ? "border-red-400" : "border-gray-200/80"
                    } rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition h-12`}
                    required
                    aria-invalid={confirmPasswordError ? "true" : "false"}
                    aria-describedby={confirmPasswordError ? "confirm-password-error" : undefined}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 sm:pr-4 text-gray-500 hover:text-gray-700 transition-colors duration-200"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                </div>
                {confirmPasswordError && (
                  <p id="confirm-password-error" className="mt-2 text-sm text-red-600" role="alert">
                    {confirmPasswordError}
                  </p>
                )}
              </div>

              <div className="flex space-x-4 pt-2">
                <motion.button
                  type="submit"
                  className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold rounded-lg shadow-lg hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 flex items-center justify-center transition-all duration-300 disabled:opacity-70"
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98, y: 0 }}
                  disabled={isLoading || !isPasswordValid || nameError || emailError || confirmPasswordError}
                  aria-label="Create account"
                >
                  {isLoading ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                      >
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Creating Account...
                    </>
                  ) : (
                    "Create Account"
                  )}
                </motion.button>
                <motion.button
                  type="button"
                  className="flex-1 py-3 bg-gray-200 text-gray-700 font-bold rounded-lg shadow-lg hover:bg-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-400 transition-all duration-300"
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.98, y: 0 }}
                  onClick={handleReset}
                  aria-label="Reset form"
                >
                  Reset
                </motion.button>
              </div>
            </form>
          </div>

          <div className="text-center mt-6 text-sm">
            <span className="text-gray-600">Already have an account? </span>
            <a href="/login" className="font-medium text-blue-600 hover:text-blue-700 transition">
              Sign In
            </a>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default SignupPage;