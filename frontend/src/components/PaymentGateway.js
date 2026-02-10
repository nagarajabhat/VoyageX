import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CreditCardIcon, XMarkIcon, CheckCircleIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';

const PaymentGateway = ({ 
  isOpen, 
  onClose, 
  amount, 
  itemName, 
  onPaymentSuccess,
  bookingData
}) => {
  const [cardData, setCardData] = useState({
    cardNumber: '',
    cardHolder: '',
    expiryDate: '',
    cvv: ''
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null); // 'processing', 'success', 'error'
  const [errorMessage, setErrorMessage] = useState('');

  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return value;
    }
  };

  const formatExpiryDate = (value) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return v.slice(0, 2) + '/' + v.slice(2, 4);
    }
    return v;
  };

  const handleCardNumberChange = (e) => {
    setCardData({ ...cardData, cardNumber: formatCardNumber(e.target.value) });
  };

  const handleExpiryChange = (e) => {
    setCardData({ ...cardData, expiryDate: formatExpiryDate(e.target.value) });
  };

  const handleCVVChange = (e) => {
    const value = e.target.value.replace(/[^0-9]/gi, '').slice(0, 4);
    setCardData({ ...cardData, cvv: value });
  };

  const validateCardData = () => {
    if (!cardData.cardNumber.replace(/\s/g, '') || cardData.cardNumber.replace(/\s/g, '').length < 13) {
      setErrorMessage('Please enter a valid card number');
      return false;
    }
    if (!cardData.cardHolder.trim()) {
      setErrorMessage('Please enter cardholder name');
      return false;
    }
    if (!cardData.expiryDate || cardData.expiryDate.length < 5) {
      setErrorMessage('Please enter valid expiry date (MM/YY)');
      return false;
    }
    if (!cardData.cvv || cardData.cvv.length < 3) {
      setErrorMessage('Please enter valid CVV');
      return false;
    }
    return true;
  };

  const handlePaymentSubmit = async () => {
    setErrorMessage('');
    
    if (!validateCardData()) {
      return;
    }

    setIsProcessing(true);
    setPaymentStatus('processing');

    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2500));

      // Simulate successful payment (90% success rate for demo)
      if (Math.random() > 0.1) {
        setPaymentStatus('success');
        
        // Call success callback with booking data
        setTimeout(() => {
          onPaymentSuccess({
            ...bookingData,
            paymentMethod: 'credit_card',
            transactionId: 'TXN_' + Date.now(),
            timestamp: new Date().toISOString(),
            amount: amount
          });
          
          // Close modal after brief delay
          setTimeout(() => {
            handleClose();
          }, 1500);
        }, 1000);
      } else {
        setPaymentStatus('error');
        setErrorMessage('Payment declined. Please check your card details and try again.');
        setIsProcessing(false);
      }
    } catch (error) {
      setPaymentStatus('error');
      setErrorMessage('An error occurred during payment processing. Please try again.');
      setIsProcessing(false);
    }
  };

  const handleClose = () => {
    if (!isProcessing) {
      setCardData({ cardNumber: '', cardHolder: '', expiryDate: '', cvv: '' });
      setPaymentStatus(null);
      setErrorMessage('');
      onClose();
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
        >
          <motion.div
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-purple-600 px-6 py-4 flex items-center justify-between text-white rounded-t-2xl">
              <div className="flex items-center gap-2">
                <CreditCardIcon className="h-6 w-6" />
                <h2 className="text-xl font-bold">Secure Payment</h2>
              </div>
              <button
                onClick={handleClose}
                disabled={isProcessing}
                className="p-1 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50"
              >
                <XMarkIcon className="h-6 w-6" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {paymentStatus === 'success' && (
                <motion.div
                  className="text-center space-y-4"
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                >
                  <CheckCircleIcon className="h-16 w-16 text-green-500 mx-auto" />
                  <h3 className="text-2xl font-bold text-gray-800">Payment Successful!</h3>
                  <p className="text-gray-600">Your booking has been confirmed and a confirmation email has been sent.</p>
                </motion.div>
              )}

              {paymentStatus === 'error' && (
                <motion.div
                  className="text-center space-y-4"
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                >
                  <ExclamationTriangleIcon className="h-16 w-16 text-red-500 mx-auto" />
                  <h3 className="text-xl font-bold text-gray-800">Payment Failed</h3>
                  <p className="text-red-600">{errorMessage}</p>
                  <button
                    onClick={() => setPaymentStatus(null)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Try Again
                  </button>
                </motion.div>
              )}

              {!paymentStatus && (
                <div className="space-y-6">
                  {/* Order Summary */}
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <h3 className="font-semibold text-gray-800 mb-3">Order Summary</h3>
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex justify-between">
                        <span className="font-medium">{itemName}</span>
                        <span className="font-semibold text-gray-800">${amount.toFixed(2)}</span>
                      </div>
                      <div className="border-t border-gray-200 pt-2 flex justify-between">
                        <span className="font-semibold text-gray-800">Total Amount</span>
                        <span className="text-lg font-bold text-blue-600">${amount.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Number */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Card Number</label>
                    <input
                      type="text"
                      placeholder="1234 5678 9012 3456"
                      maxLength="19"
                      value={cardData.cardNumber}
                      onChange={handleCardNumberChange}
                      disabled={isProcessing}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors disabled:bg-gray-100"
                    />
                  </div>

                  {/* Card Holder */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Cardholder Name</label>
                    <input
                      type="text"
                      placeholder="John Doe"
                      value={cardData.cardHolder}
                      onChange={(e) => setCardData({ ...cardData, cardHolder: e.target.value })}
                      disabled={isProcessing}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors disabled:bg-gray-100"
                    />
                  </div>

                  {/* Expiry and CVV */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Expiry Date</label>
                      <input
                        type="text"
                        placeholder="MM/YY"
                        maxLength="5"
                        value={cardData.expiryDate}
                        onChange={handleExpiryChange}
                        disabled={isProcessing}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors disabled:bg-gray-100"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">CVV</label>
                      <input
                        type="text"
                        placeholder="123"
                        maxLength="4"
                        value={cardData.cvv}
                        onChange={handleCVVChange}
                        disabled={isProcessing}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-colors disabled:bg-gray-100"
                      />
                    </div>
                  </div>

                  {/* Error Message */}
                  {errorMessage && (
                    <motion.div
                      className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                    >
                      {errorMessage}
                    </motion.div>
                  )}

                  {/* Security Info */}
                  <div className="text-center text-xs text-gray-500">
                    <p>🔒 Your payment information is secure and encrypted</p>
                  </div>

                  {/* Buttons */}
                  <div className="flex gap-3">
                    <button
                      onClick={handleClose}
                      disabled={isProcessing}
                      className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 font-semibold rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <motion.button
                      onClick={handlePaymentSubmit}
                      disabled={isProcessing}
                      className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      {isProcessing ? (
                        <>
                          <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Processing...
                        </>
                      ) : (
                        <>
                          <CreditCardIcon className="h-5 w-5" />
                          Pay ${amount.toFixed(2)}
                        </>
                      )}
                    </motion.button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default PaymentGateway;
