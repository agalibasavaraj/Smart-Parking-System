import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { ParkingLocation } from '../types';
import { X, CheckCircle, Navigation, Loader } from './Icons';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  spot: ParkingLocation | null;
  spotId: string | null;
  fastTrack?: boolean;
}

const BookingModal: React.FC<BookingModalProps> = ({ isOpen, onClose, spot, spotId, fastTrack }) => {
  const [duration, setDuration] = useState(1);
  const [step, setStep] = useState<'details' | 'payment' | 'confirmation'>('details');
  const [isProcessing, setIsProcessing] = useState(false);
  const [bookingDetails, setBookingDetails] = useState<{id: string, time: string} | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [transactionDetails, setTransactionDetails] = useState<{ id: string, amount: number } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      // Add a delay to allow the exit animation to complete before resetting state
      setTimeout(() => {
        setDuration(1);
        setStep('details');
        setIsProcessing(false);
        setBookingDetails(null);
        setQrCodeUrl(null);
        setTransactionDetails(null);
      }, 300);
    }
  }, [isOpen]);

  useEffect(() => {
    // Effect to show notification on confirmation.
    if (step === 'confirmation' && spot && bookingDetails) {
      const savedSettings = localStorage.getItem('notificationSettings');
      // Default to true for confirmations if settings are not found
      const settings = savedSettings ? JSON.parse(savedSettings) : { confirmations: true };

      if (Notification.permission === 'granted' && settings.confirmations) {
        const isBulk = spotId === 'ALL_AVAILABLE';
        const spotIdentifier = isBulk ? `${spot.availableSlots} spots` : `spot ${spotId}`;

        const notificationTitle = 'Booking Confirmed!';
        const notificationOptions = {
          body: `Your parking at ${spot.name} (${spotIdentifier}) is confirmed. ID: ${bookingDetails.id}`,
        };
        
        new Notification(notificationTitle, notificationOptions);
      }
    }
  }, [step, spot, spotId, bookingDetails]);

  const handleClose = () => {
    if (isProcessing) return;
    onClose();
  };
  
  const handlePaymentConfirmation = () => {
      setIsProcessing(true);
      setTimeout(() => {
          const newBookingId = `BK-${Date.now().toString().slice(-6)}`;
          const newBookingTime = new Date().toLocaleString('en-IN', {
              day: 'numeric',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit',
              hour12: true
          });
          setBookingDetails({ id: newBookingId, time: newBookingTime });
          setStep('confirmation');
          setIsProcessing(false);
      }, 2000);
  }

  const backdropVariants: Variants = {
    visible: { opacity: 1 },
    hidden: { opacity: 0 },
  };

  const modalVariants: Variants = {
    hidden: { y: "100vh", opacity: 0 },
    visible: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 300, damping: 30 } },
    exit: { y: "100vh", opacity: 0, transition: { duration: 0.3 } }
  };

  if (!spot) return null;

  const isBulkBooking = spotId === 'ALL_AVAILABLE';
  const spotsToBook = isBulkBooking ? spot.availableSlots : 1;
  const totalAmount = duration * spot.pricePerHour * spotsToBook;

  const handleProceedToPayment = () => {
    const txnId = `TXN-${Date.now().toString().slice(-8)}`;
    setTransactionDetails({ id: txnId, amount: totalAmount });

    const upiString = `upi://pay?pa=smartpark@okaxis&pn=Smart Parking System&am=${totalAmount.toFixed(2)}&cu=INR&tn=${txnId}`;
    const encodedUpiString = encodeURIComponent(upiString);
    const apiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=192x192&data=${encodedUpiString}&qzone=1&bgcolor=ffffff`;
    
    setQrCodeUrl(apiUrl);
    setStep('payment');
  };

  const renderContent = () => {
    switch (step) {
      case 'details':
        return (
          <>
            <h2 className="text-2xl font-bold text-emerald-400">{spot.name}</h2>
            <p className="text-sm text-gray-400 mb-6">{spot.address}</p>
            
            <div className="space-y-4">
                <div className="flex justify-between items-center bg-gray-800 p-3 rounded-lg">
                    <span className="text-gray-300">Price per hour</span>
                    <span className="font-bold text-white">₹{spot.pricePerHour}</span>
                </div>
                 {isBulkBooking && (
                    <div className="flex justify-between items-center bg-gray-800 p-3 rounded-lg">
                        <span className="text-gray-300">Spots to Book</span>
                        <span className="font-bold text-white">{spotsToBook} (All Available)</span>
                    </div>
                )}
                 <div className="flex justify-between items-center bg-gray-800 p-3 rounded-lg">
                    <label htmlFor="duration" className="text-gray-300">Duration (hours)</label>
                    <div className="flex items-center gap-3">
                        <button onClick={() => setDuration(d => Math.max(1, d - 1))} className="w-8 h-8 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors">-</button>
                        <span className="font-bold text-white w-8 text-center">{duration}</span>
                        <button onClick={() => setDuration(d => d + 1)} className="w-8 h-8 rounded-full bg-gray-700 hover:bg-gray-600 transition-colors">+</button>
                    </div>
                </div>
                 <div className="flex justify-between items-center bg-gray-800 p-3 rounded-lg">
                    <span className="text-gray-300">Total Amount</span>
                    <span className="font-bold text-emerald-400 text-xl">₹{totalAmount}</span>
                </div>
            </div>

            <div className="mt-8 flex gap-4">
                <a 
                    href={`https://www.google.com/maps/dir/?api=1&destination=${spot.coords[0]},${spot.coords[1]}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                >
                    <Navigation className="w-5 h-5"/>
                    <span>Navigate</span>
                </a>
                <button onClick={handleProceedToPayment} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-lg transition-colors">
                    Proceed to Pay
                </button>
            </div>
          </>
        );
      case 'payment':
        return (
            <div className="text-center">
                <button onClick={() => setStep('details')} className="absolute top-4 left-4 text-gray-400 hover:text-white">&larr; Back</button>
                <h2 className="text-2xl font-bold text-emerald-400">Complete Payment</h2>
                <p className="text-sm text-gray-400 mb-4">Scan QR code to pay ₹{transactionDetails?.amount.toFixed(2)}</p>
                <div className="bg-white p-4 rounded-lg inline-block w-56 h-56 flex items-center justify-center">
                    {qrCodeUrl ? (
                        <img src={qrCodeUrl} alt="Payment QR Code" className="w-48 h-48"/>
                    ) : (
                        <div className="w-48 h-48 flex items-center justify-center">
                            <Loader className="w-12 h-12 animate-spin text-gray-500" />
                        </div>
                    )}
                </div>
                <p className="text-xs text-gray-500 mt-2">This is a simulated payment.</p>
                <button onClick={handlePaymentConfirmation} disabled={isProcessing} className="w-full mt-6 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
                    {isProcessing ? <Loader className="w-6 h-6 animate-spin"/> : 'Confirm Payment'}
                </button>
            </div>
        );
      case 'confirmation':
        return (
            <div className="text-center flex flex-col items-center justify-center h-full pt-8 pb-4">
                <motion.div initial={{ scale: 0 }} animate={{ scale: 1, transition: { type: 'spring', delay: 0.2 } }}>
                    <CheckCircle className="w-24 h-24 text-emerald-400 mb-6"/>
                </motion.div>
                <h2 className="text-3xl font-bold text-white mb-2">Booking Confirmed!</h2>
                <p className="text-gray-400">Your parking spot at <span className="font-semibold text-gray-300">{spot.name}</span> is reserved.</p>
                
                {bookingDetails && (
                    <div className="mt-6 w-full bg-gray-800/50 p-4 rounded-lg text-left text-sm space-y-3 border border-gray-700">
                        <div className="flex justify-between">
                            <span className="text-gray-400">Booking ID</span>
                            <span className="font-mono text-white">{bookingDetails.id}</span>
                        </div>
                        {isBulkBooking ? (
                            <div className="flex justify-between">
                                <span className="text-gray-400">Parking Spots</span>
                                <span className="font-mono text-white font-bold">{spotsToBook} (All Available)</span>
                            </div>
                        ) : spotId && (
                            <div className="flex justify-between">
                                <span className="text-gray-400">Parking Spot</span>
                                <span className="font-mono text-white font-bold">{spotId}</span>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <span className="text-gray-400">Duration</span>
                            <span className="font-mono text-white">{duration} hour{duration > 1 ? 's' : ''}</span>
                        </div>
                        <div className="flex justify-between text-base font-semibold border-t border-gray-700 pt-3 mt-2">
                            <span className="text-gray-300">Total Amount</span>
                            <span className="font-mono text-emerald-400">₹{totalAmount}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                            <span className="text-gray-500">Time of Booking</span>
                            <span className="font-mono text-gray-400">{bookingDetails.time}</span>
                        </div>
                    </div>
                )}
                
                <p className="text-xs text-gray-500 mt-4">A receipt has been sent to your email.</p>
                
                <button onClick={handleClose} className="w-full mt-8 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 px-4 rounded-lg transition-colors">
                    Done
                </button>
            </div>
        );
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 bg-black/70 flex justify-center items-end z-50"
          onClick={handleClose}
          initial="hidden"
          animate="visible"
          exit="hidden"
          variants={backdropVariants}
        >
          <motion.div
            className="bg-gray-900 text-white w-full max-w-lg rounded-t-2xl shadow-2xl p-6 relative"
            style={{ minHeight: '450px' }}
            onClick={e => e.stopPropagation()}
            variants={modalVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
          >
            {step !== 'confirmation' && step !== 'payment' && (
                <button onClick={handleClose} className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors" aria-label="Close">
                    <X className="w-6 h-6"/>
                </button>
            )}
            {renderContent()}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default BookingModal;
