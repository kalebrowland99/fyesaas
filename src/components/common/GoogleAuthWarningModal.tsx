import React from 'react';
import { motion } from 'framer-motion';
import Spinner from './Spinner';

interface GoogleAuthWarningModalProps {
  isOpen: boolean;
  onClose: () => void;
  onContinue: () => void;
  serviceName: 'Gmail' | 'Calendar' | 'Google';
  isLoading?: boolean;
}

const GoogleAuthWarningModal: React.FC<GoogleAuthWarningModalProps> = ({
  isOpen,
  onClose,
  onContinue,
  serviceName,
  isLoading = false
}) => {
  if (!isOpen) return null;

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Blurred, dark background */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose}></div>

      {/* Modal content */}
      <motion.div
        className="relative w-full max-w-[500px] z-10 overflow-hidden rounded-2xl border border-gray-200/50 shadow-2xl bg-white"
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: "spring", bounce: 0.3 }}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h2 className="text-xl font-semibold text-gray-900">Connect {serviceName}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Close"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M6 18L18 6M6 6L18 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="p-6">
          {/* Warning message */}
          <div className="mb-6">
            <div className="bg-blue-50 rounded-xl p-4 mb-4">
              <p className="text-blue-700 text-sm leading-relaxed">
                <span className="font-medium">Our app is currently in the verification process with Google.</span> When you proceed, you'll see an "unverified app" warning. This is normal and expected during our verification period.
              </p>
            </div>
          </div>

          {/* GIF tutorial */}
          <div className="mb-6">
            <div className="relative pb-[56.25%] h-0 overflow-hidden rounded-xl bg-gray-50 border border-gray-200">
              <img
                src="/images/verification-gif.gif"
                alt="Tutorial on navigating Google consent screen"
                className="absolute top-0 left-0 w-full h-full object-cover"
              />
            </div>
            <p className="text-gray-500 text-xs text-center mt-4">
              Your data remains secure, and we only access what's necessary.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex justify-end">
            <button
              onClick={onContinue}
              disabled={isLoading}
              className="w-full py-4 bg-black text-white rounded-xl font-medium hover:bg-gray-900 transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <Spinner size="h-4 w-4" />
                  <span className="ml-2">Connecting...</span>
                </>
              ) : (
                "Continue"
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default GoogleAuthWarningModal; 