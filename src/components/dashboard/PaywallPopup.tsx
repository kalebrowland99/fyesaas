import React, { useState, useRef } from "react";
import { motion } from "framer-motion";
// import { PaymentFormWrapper } from "./PaymentFormWrapper"; // Commented out as we're focusing on content display
import { CheckIcon, BoltIcon as LocalBoltIcon } from "./icons"; // Renamed to avoid conflict if Paywall.tsx BoltIcon is different
import staricon from "../../assets/staricon.svg"; // Assuming path from Paywall.tsx relative to PaywallPopup.tsx
import confetti from "canvas-confetti";
import { useNavigate } from "react-router-dom";

// If BoltIcon from Paywall.tsx is preferred and different from local one:
const BoltIconFromPaywall = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" className="mr-2 flex-shrink-0 text-yellow-400" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M13 10V3L4 14H11V21L20 10H13Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Toggle switch component for billing period
const BillingToggle = ({ isAnnual, onChange }: { isAnnual: boolean, onChange: (isAnnual: boolean) => void }) => {
  const switchRef = useRef<HTMLDivElement>(null);

  const handleToggle = () => {
    const newValue = !isAnnual;
    onChange(newValue);
    
    // Trigger confetti when switching to annual
    if (newValue && switchRef.current) {
      const rect = switchRef.current.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      
      confetti({
        particleCount: 50,
        spread: 60,
        origin: {
          x: x / window.innerWidth,
          y: y / window.innerHeight,
        },
        colors: ['#7F56FD', '#6942E0', '#FFD700', '#FFC0CB'],
        ticks: 200,
        gravity: 1.2,
        decay: 0.94,
        startVelocity: 30,
        shapes: ['circle'],
      });
    }
  };

  return (
    <div className="flex items-center justify-center mb-6">
      <span className={`mr-3 text-sm font-medium ${!isAnnual ? 'text-black' : 'text-gray-500'}`}>Monthly</span>
      <div 
        ref={switchRef}
        onClick={handleToggle} 
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${isAnnual ? 'bg-[#7F56FD]' : 'bg-gray-300'}`}
      >
        <span 
          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isAnnual ? 'translate-x-6' : 'translate-x-1'}`} 
        />
      </div>
      <span className={`ml-3 text-sm font-medium flex items-center ${isAnnual ? 'text-black' : 'text-gray-500'}`}>
        Annual
        <span className="ml-2 bg-yellow-100 text-yellow-800 text-xs font-medium px-2 py-0.5 rounded">Save 20%</span>
      </span>
    </div>
  );
};

interface PaywallPopupProps {
  onClose: () => void;
  subscriptionStatus?: string | null;
}

export const PaywallPopup: React.FC<PaywallPopupProps> = ({ onClose, subscriptionStatus = null }) => {
  // Use LocalBoltIcon or BoltIconFromPaywall as needed. For now, let's assume BoltIconFromPaywall for closer match.
  const BoltIconToUse = BoltIconFromPaywall;
  const [isAnnual, setIsAnnual] = useState(false);
  const navigate = useNavigate();
  
  // Calculate price based on billing period
  const monthlyPrice = 25;
  const annualPrice = Math.floor(monthlyPrice * 12 * 0.8); // 20% discount
  const displayPrice = isAnnual ? annualPrice : monthlyPrice;
  const billingPeriod = isAnnual ? "year" : "month";

  // Get status-specific content
  const getStatusSpecificContent = () => {
    switch (subscriptionStatus) {
      case 'past_due':
        return {
          title: 'Payment Failed',
          message: 'Your last payment was unsuccessful. Please update your payment method to continue accessing premium features.',
          buttonText: 'Update Payment Method',
          headerClass: 'bg-yellow-600',
          alertClass: 'bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-lg mb-6'
        };
      case 'canceled':
      case 'cancelled':
        return {
          title: 'Subscription Canceled',
          message: 'Your subscription has been canceled and will expire at the end of your current billing period. Resubscribe now to maintain access.',
          buttonText: 'Resubscribe',
          headerClass: 'bg-gray-700',
          alertClass: 'bg-gray-50 border border-gray-200 text-gray-700 px-4 py-3 rounded-lg mb-6'
        };
      case 'expired':
        return {
          title: 'Subscription Expired',
          message: 'Your trial or subscription has expired. Subscribe now to continue accessing premium features.',
          buttonText: 'Subscribe Now',
          headerClass: 'bg-red-700',
          alertClass: 'bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6'
        };
      case 'unpaid':
        return {
          title: 'Payment Required',
          message: 'We were unable to process your payment after multiple attempts. Please update your payment method to restore access.',
          buttonText: 'Update Payment Method',
          headerClass: 'bg-red-700',
          alertClass: 'bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6'
        };
      default:
        return {
          title: 'Premium Plan',
          message: null,
          buttonText: 'Subscribe Now',
          headerClass: 'bg-black',
          alertClass: null
        };
    }
  };

  const statusContent = getStatusSpecificContent();

  const handleManageSubscription = () => {
    onClose();
    navigate('/subscription');
  };

  const features = [
    "Unlimited clients and projects",
    "Invoices and payments",
    "Proposals and contracts",
    "Calendar",
    "Client portal",
    "Scheduler",
    "QuickBooks Online integration",
    "Unlimited team members",
    "No \"Powered by GummyBook\"",
    "Advanced reports",
    "Migration Specialist",
  ];

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-4" // Added p-4 from PaywallOverlay
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <div className="absolute inset-0 bg-black/60" onClick={onClose}></div>

      <motion.div
        className="relative w-full max-w-[480px] z-10 overflow-hidden rounded-3xl border border-gray-200 shadow-2xl bg-white" // Classes from PaywallOverlay
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: "spring", bounce: 0.3 }}
      >
        {/* Header - Adapted from PaywallOverlay, but keeping existing X button logic */}
        <div className={`py-3 ${statusContent.headerClass} text-white text-center font-medium relative`}>
          {statusContent.title}
          <button
            onClick={onClose}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-300 hover:text-white p-1" // Adjusted styling for X
            aria-label="Close paywall"
          >
            <svg
              width="20" // Slightly smaller X
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M6 18L18 6M6 6L18 18"
                stroke="currentColor"
                strokeWidth="2.5" // Slightly bolder X
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="px-8 py-6"> {/* Padding from PaywallOverlay */}
          {statusContent.message && (
            <div className={statusContent.alertClass}>
              <p>{statusContent.message}</p>
              
              {(subscriptionStatus === 'canceled' || subscriptionStatus === 'cancelled') && (
                <p className="mt-2 text-sm">
                  You still have access until your current billing period ends.
                </p>
              )}
              
              {subscriptionStatus === 'past_due' && (
                <div className="mt-3">
                  <button
                    onClick={handleManageSubscription}
                    className="text-yellow-800 bg-yellow-100 hover:bg-yellow-200 font-medium rounded-lg text-sm px-4 py-2 text-center"
                  >
                    Manage Subscription
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="text-center mb-6">
            <div className="flex items-center justify-center my-2">
              <h1 className="text-4xl font-bold">{isAnnual ? "Annual Free Trial" : "Free Trial"}</h1>
              <span className="text-yellow-400 text-2xl ml-2">
                <img src={staricon} alt="Star" />
              </span>
            </div>
            <p className="text-gray-500 text-xl text-center font-semibold mt-3">Limited Time Offer</p>
            <div className="h-px bg-black/60 my-6"></div>
          </div>

          {/* Billing toggle */}
          <BillingToggle isAnnual={isAnnual} onChange={setIsAnnual} />

          {/* Features list from PaywallOverlay */}
          <ul className="space-y-3 mb-6"> {/* Adjusted space-y for potentially more items */}
            {features.map((feature) => (
              <li key={feature} className="flex items-center gap-2">
                <CheckIcon /> {/* Using CheckIcon from ./icons */}
                <span className='font-normal text-[17px]'>{feature}</span>
              </li>
            ))}
          </ul>

          {/* Checkout button */}
          <button
            onClick={handleManageSubscription}
            className={`w-full py-4 text-white rounded-xl font-medium transition-all text-center bg-[#7F56FD] hover:bg-[#6942E0]`}
          >
            {statusContent.buttonText}
          </button>

          <p className="text-center text-gray-500 text-sm mt-4">
            {isAnnual 
              ? "Start with a free trial, then $240/year" 
              : "Start with a free trial, then $25/month"}
          </p>

        </div>
      </motion.div>
    </motion.div>
  );
};
