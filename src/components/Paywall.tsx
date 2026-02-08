import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Dashboard from './dashboard/index';
import { supabase } from '../lib/supabase';
import { Check } from 'lucide-react';
import staricon from '../assets/staricon.svg';
import Spinner from './common/Spinner';
import confetti from 'canvas-confetti';


const BoltIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" className="mr-2 flex-shrink-0 text-yellow-400" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M13 10V3L4 14H11V21L20 10H13Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface CheckoutFormProps {
  displayAsJoined?: boolean;
  isAnnual?: boolean;
}

const CheckoutForm = ({ displayAsJoined = false, isAnnual = false }: CheckoutFormProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: functionsError } = await supabase.functions.invoke('create-checkout-session', {
        body: { isAnnual }
      });

      if (functionsError) {
        console.error("Supabase function error:", functionsError);
        throw new Error(`Failed to create checkout session: ${functionsError.message}`);
      }

      if (data && data.sessionUrl) {
        window.location.href = data.sessionUrl;
      } else {
        throw new Error("Checkout session URL was not returned from the server.");
      }
    } catch (err: any) {
      console.error("Checkout handling error:", err);
      setError(`Error: ${err.message || 'Could not initiate checkout.'}`);
      setIsLoading(false);
    }
  };

  const handleSubmitOrClick = (e: React.FormEvent | React.MouseEvent) => {
    e.preventDefault();
    if (displayAsJoined || isLoading) return;
    handleCheckout();
  };

  return (
    <form onSubmit={handleSubmitOrClick}>
      <motion.button
        type="submit"
        className={`w-full py-4 px-6 rounded-full text-center font-medium bg-black text-white transition-all relative overflow-hidden ${
          displayAsJoined ? 'cursor-default opacity-50' : 'hover:bg-gray-900'
        }`}
        whileHover={!displayAsJoined ? { scale: 1.02 } : {}}
        whileTap={!displayAsJoined ? { scale: 0.98 } : {}}
        disabled={isLoading || displayAsJoined}
      >
        {isLoading ? (
          <div className="flex items-center justify-center">
            <Spinner size="h-5 w-5" />
            <span className="ml-3">Processing...</span>
          </div>
        ) : (
          "Try out"
        )}
      </motion.button>
    </form>
  );
};

const WaitlistFormWrapper = ({ displayAsJoined = false, isAnnual = false }: CheckoutFormProps) => {
  console.log("WaitlistFormWrapper Render - Received displayAsJoined:", displayAsJoined, "isAnnual:", isAnnual);
  return (
    <CheckoutForm displayAsJoined={displayAsJoined} isAnnual={isAnnual} />
  );
};

// Toggle switch component for billing period
const BillingToggle = ({ isAnnual, onChange }: { isAnnual: boolean, onChange: (isAnnual: boolean) => void }) => {
  const switchRef = useRef<HTMLDivElement>(null);

  const handleToggle = () => {
    const newValue = !isAnnual;
    onChange(newValue);
  };

  return (
    <div className="flex items-center justify-center gap-4">
      <button
        onClick={() => onChange(false)}
        className={`text-base font-medium ${!isAnnual ? 'text-black' : 'text-gray-500'}`}
      >
        Monthly
      </button>
      <div 
        ref={switchRef}
        onClick={handleToggle} 
        className={`relative inline-flex h-8 w-14 items-center rounded-full transition-colors cursor-pointer ${isAnnual ? 'bg-black' : 'bg-gray-300'}`}
      >
        <span 
          className={`inline-block h-6 w-6 transform rounded-full bg-white transition-transform ${isAnnual ? 'translate-x-7' : 'translate-x-1'}`} 
        />
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => onChange(true)}
          className={`text-base font-medium ${isAnnual ? 'text-black' : 'text-gray-500'}`}
        >
          Annual
        </button>
        {isAnnual && (
          <span className="bg-[#ECFDF3] text-[#027A48] text-sm font-medium px-2.5 py-1 rounded-full ml-2">2 Months Free</span>
        )}
      </div>
    </div>
  );
};

interface PaywallOverlayProps {
  checkoutJustCompleted?: boolean;
  isPresalePaidUser?: boolean;
  subscriptionStatus?: string | null;
}

const CrownIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M13.3333 5.33333L10 8L8 2.66667L6 8L2.66667 5.33333L3.33333 11.3333H12.6667L13.3333 5.33333Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M4 13.3333H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const CheckIcon = () => (
  <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
      <path d="M10 3L4.5 8.5L2 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  </div>
);

const ExternalLinkIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
    <path d="M12 8.66667V12.6667C12 13.0203 11.8595 13.3594 11.6095 13.6095C11.3594 13.8595 11.0203 14 10.6667 14H3.33333C2.97971 14 2.64057 13.8595 2.39052 13.6095C2.14048 13.3594 2 13.0203 2 12.6667V5.33333C2 4.97971 2.14048 4.64057 2.39052 4.39052C2.64057 4.14048 2.97971 4 3.33333 4H7.33333" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M10 2H14V6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M6.66667 9.33333L14 2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const CartIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M5 2.5L2.5 5.83333V16.6667C2.5 17.1087 2.67559 17.5326 2.98816 17.8452C3.30072 18.1577 3.72464 18.3333 4.16667 18.3333H15.8333C16.2754 18.3333 16.6993 18.1577 17.0118 17.8452C17.3244 17.5326 17.5 17.1087 17.5 16.6667V5.83333L15 2.5H5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M2.5 5.83333H17.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M13.3333 9.16667C13.3333 10.0507 12.9821 10.8986 12.357 11.5237C11.7319 12.1488 10.884 12.5 10 12.5C9.11595 12.5 8.26809 12.1488 7.64297 11.5237C7.01785 10.8986 6.66667 10.0507 6.66667 9.16667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const DotIcon = ({ active }: { active: boolean }) => (
  <div 
    className={`w-2 h-2 rounded-full transition-all duration-200 ${
      active ? 'bg-gray-900 w-4' : 'bg-gray-300'
    }`}
  />
);

const ShieldIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M8.125 9.375L9.375 10.625L11.875 8.125M10 2.5L3.75 4.375V8.75C3.75 12.5 6.25 16.25 10 17.5C13.75 16.25 16.25 12.5 16.25 8.75V4.375L10 2.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const BellIcon = () => (
  <div className="w-6 h-6 flex items-center justify-center relative">
    <svg 
      width="24" 
      height="24" 
      viewBox="0 0 20 20" 
      fill="none" 
      className="animate-swing"
      style={{
        transformOrigin: '50% 15%',
        animation: 'swing 2s ease-in-out infinite'
      }}
    >
      <path 
        d="M15 6.5C15 5.17392 14.4732 3.90215 13.5355 2.96447C12.5979 2.02678 11.3261 1.5 10 1.5C8.67392 1.5 7.40215 2.02678 6.46447 2.96447C5.52678 3.90215 5 5.17392 5 6.5C5 11.5 2.5 13 2.5 13H17.5C17.5 13 15 11.5 15 6.5Z" 
        stroke="#6B7280" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
        fill="none"
      />
      <path 
        d="M11.7317 16.25C11.6125 16.4472 11.4467 16.6123 11.2486 16.7288C11.0505 16.8452 10.8266 16.9090 10.5984 16.9141C10.3701 16.9193 10.1436 16.8656 9.94068 16.7584C9.73777 16.6511 9.56476 16.4937 9.43665 16.3016" 
        stroke="#6B7280" 
        strokeWidth="1.5" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </svg>
    <div className="absolute -top-0.5 -right-0.5 bg-red-500 rounded-full w-3.5 h-3.5 flex items-center justify-center">
      <span className="text-white text-xs font-bold leading-none">1</span>
    </div>
  </div>
);

const ArrowRightIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M4.16666 10H15.8333M15.8333 10L10.8333 5M15.8333 10L10.8333 15" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const testimonials = [
  {
    id: 1,
    name: "Lisa Chen",
    role: "Wedding Photographer",
    image: "https://randomuser.me/api/portraits/women/44.jpg",
    quote: "Out of all the software that I've used in 8+ years, invoices are paid 10x faster whenever I've used ChatMRR.",
    stars: 5
  },
  {
    id: 2,
    name: "Michael Canfield",
    role: "Entrepreneur",
    image: "https://randomuser.me/api/portraits/men/32.jpg",
    quote: "I have been utilizing ChatMRR for months for all of my businesses. It is extremely user-friendly, convenient, and it gives me exactly what I need to provide my clients a smooth and seamless journey.",
    stars: 4.5
  },
  {
    id: 3,
    name: "Emma Rowlett",
    role: "Wedding Event Planner",
    image: "https://randomuser.me/api/portraits/women/68.jpg",
    quote: "ChatMRR has helped me streamline my business in a way that allows me to scale and have more time for myself and family.",
    stars: 5
  },
  {
    id: 4,
    name: "Malike Johnson",
    role: "Agency Owner",
    image: "https://randomuser.me/api/portraits/men/91.jpg",
    quote: "This made my client onboarding so smooth. I can send contracts, invoices, and questionnaires all in one go.",
    stars: 5
  },
  {
    id: 5,
    name: "Olivia Martinez",
    role: "Virtual Assistant",
    image: "https://randomuser.me/api/portraits/women/22.jpg",
    quote: "I was super overwhelmed trying to keep track of emails and payments, Gummybook just makes it easier to stay on top of things.",
    stars: 5
  }
];

export const PaywallOverlay = ({
  checkoutJustCompleted = false,
  isPresalePaidUser = false,
  subscriptionStatus = null
}: PaywallOverlayProps) => {
  useEffect(() => {
    // Prevent body scrolling when paywall is shown
    document.body.style.overflow = 'hidden';
    return () => {
      // Re-enable scrolling when paywall is removed
      document.body.style.overflow = 'auto';
    };
  }, []);

  const [isAnnual, setIsAnnual] = useState(true);
  const [currentTestimonial, setCurrentTestimonial] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const shouldDisplayAsJoined = checkoutJustCompleted || isPresalePaidUser;

  // Calculate price based on billing period
  const biAnnualPrice = 25 * 6; // 6 months at $25/month = $25
  const annualPrice = Math.floor(biAnnualPrice * 2 * 0.8); // 20% discount for annual
  const displayPrice = isAnnual ? annualPrice : biAnnualPrice;
  const billingPeriod = isAnnual ? "year" : "6 months";

  // Handle Stripe checkout
  const handleCheckout = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: functionsError } = await supabase.functions.invoke('create-checkout-session', {
        body: { isAnnual }
      });

      if (functionsError) {
        console.error("Supabase function error:", functionsError);
        throw new Error(`Failed to create checkout session: ${functionsError.message}`);
      }

      if (data && data.sessionUrl) {
        window.location.href = data.sessionUrl;
      } else {
        throw new Error("Checkout session URL was not returned from the server.");
      }
    } catch (err: any) {
      console.error("Checkout handling error:", err);
      setError(`Error: ${err.message || 'Could not initiate checkout.'}`);
      setIsLoading(false);
    }
  };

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
          message: 'Your subscription has been canceled. Resubscribe now to maintain access.',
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
          buttonText: 'Try for free',
          headerClass: 'bg-black',
          alertClass: null
        };
    }
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTestimonial((prev) => (prev + 1) % testimonials.length);
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="absolute inset-0 min-h-[200vh] bg-black/60 backdrop-blur-sm"></div>

      <div className="relative z-10 min-h-screen w-full flex items-center justify-center py-4 sm:py-8 px-4">
        <div className="w-full max-w-[900px] bg-white rounded-2xl sm:rounded-3xl border border-gray-200 shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 lg:divide-x divide-gray-200">
            {/* Left Column - Main Content */}
            <div className="p-6 sm:p-8 flex flex-col h-full">
              <div className="flex-1">
                <div className="flex items-center justify-between mb-6">
                  <div className="inline-flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full">
                    <CrownIcon />
                    <span className="text-sm font-medium">Premium Plan</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="relative">
                      {isAnnual && (
                        <span className="absolute -top-7 left-[50%] -translate-x-[50%] whitespace-nowrap bg-[#ECFDF3] text-[#027A48] text-xs font-medium px-2.5 py-1 rounded-full">2 Months Free</span>
                      )}
                      <div 
                        onClick={() => setIsAnnual(!isAnnual)} 
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${isAnnual ? 'bg-[#22C55E]' : 'bg-gray-300'}`}
                      >
                        <span 
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isAnnual ? 'translate-x-6' : 'translate-x-1'}`} 
                        />
                      </div>
                    </div>
                    <span className={`text-sm font-medium ${isAnnual ? 'text-black' : 'text-gray-500'}`}>
                      {isAnnual ? 'Annual' : 'Bi-Annual'}
                    </span>
                  </div>
                </div>

                <h1 className="hidden lg:block text-2xl sm:text-[32px] font-bold leading-tight mb-3">Start Your Trial</h1>
                <p className="hidden lg:block text-gray-600 text-base sm:text-lg mb-8">Focus on what you love while we handle the busywork.</p>

                <div className="mb-6">
                  <div className="flex items-baseline gap-3">
                    <span className="text-4xl sm:text-[40px] font-bold">Free</span>
                    <span className="text-gray-500 line-through text-xl sm:text-2xl">
                      ${isAnnual ? '20' : '25'}
                    </span>
                  </div>
                </div>

                {/* Desktop Key Benefits Section */}
                <div className="hidden lg:block space-y-4 mb-8">
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">One plan, lifetime updates</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-gray-700">
                      <ShieldIcon />
                    </div>
                    <span className="text-gray-700">30-day money-back guarantee</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-gray-700">
                      <BellIcon />
                    </div>
                    <span className="text-gray-700">We'll send you a reminder before your free trial ends</span>
                  </div>
                </div>

                {/* Mobile Features Section */}
                <div className="lg:hidden mb-8">
                  <h2 className="text-xl font-semibold mb-6">Included Features</h2>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">Unlimited clients and projects</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">Invoices and payments</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">Proposals and contracts</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">Calendar</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">Client portal</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">Scheduler</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">QuickBooks Online integration</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">Unlimited team members</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">No "Powered by ChatMRR"</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">Advanced reports</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">Migration Specialist</span>
                    </div>
                  </div>

                  {/* Trial reminder moved under Migration Specialist on mobile */}
                  <div className="mt-6 pt-4 border-t border-gray-200">
                    <div className="flex items-center gap-3">
                      <div className="text-gray-700">
                        <BellIcon />
                      </div>
                      <span className="text-gray-700">We'll send you a reminder before your free trial ends</span>
                    </div>
                  </div>
                </div>

                {/* Mobile Button Section */}
                <div className="lg:hidden space-y-5">
                  {error && (
                    <div className="text-red-600 text-sm text-center mb-3">
                      {error}
                    </div>
                  )}
                  
                  <div className="flex flex-col items-center space-y-3">
                    {/* No Payment Due Now indicator */}
                    <div className="flex items-center justify-center gap-2">
                      <svg width="20" height="20" viewBox="0 0 16 16" fill="none">
                        <path d="M13.3333 4L6 11.3333L2.66667 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                      <span className="text-base font-medium text-gray-700">No Payment Due Now</span>
                    </div>
                    
                    <button
                      onClick={handleCheckout}
                      disabled={isLoading || shouldDisplayAsJoined}
                      className={`w-full flex items-center justify-center bg-black text-white py-4 px-5 rounded-lg font-medium transition-colors relative ${
                        isLoading || shouldDisplayAsJoined 
                          ? 'opacity-50 cursor-not-allowed' 
                          : 'hover:bg-gray-900'
                      }`}
                    >
                      {isLoading ? (
                        <div className="flex items-center gap-2">
                          <Spinner size="h-5 w-5" />
                          <span>Processing...</span>
                        </div>
                      ) : (
                        <>
                          <span>Try for $0.00</span>
                          <div className="absolute right-5">
                            <ArrowRightIcon />
                          </div>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-gray-500 text-[13px] sm:text-sm text-center mt-2 h-5">
                    {isAnnual 
                      ? 'Just $20 per month (billed annually)'
                      : 'Just $25 per month (billed bi-annually)'}
                  </p>
                </div>

                {/* Mobile Testimonial and Benefits Sections */}
                <div className="lg:hidden mt-8 pt-8 border-t border-gray-200">
                  <motion.div
                    key={currentTestimonial}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.5, ease: "easeInOut" }}
                    className="bg-white rounded-lg"
                  >
                    <div className="flex items-center gap-4 mb-3">
                      <img
                        src={testimonials[currentTestimonial].image}
                        alt={testimonials[currentTestimonial].name}
                        className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="font-medium text-gray-900 truncate">{testimonials[currentTestimonial].name}</h3>
                        <p className="text-gray-500 text-sm truncate">{testimonials[currentTestimonial].role}</p>
                      </div>
                      <div className="flex-shrink-0 ml-auto">
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((star, i) => (
                            <span key={i} className="text-yellow-400">
                              {testimonials[currentTestimonial].stars >= star ? "★" : 
                               testimonials[currentTestimonial].stars === star - 0.5 ? "★" : "☆"}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="h-[48px] overflow-y-scroll overscroll-contain custom-scrollbar">
                      <p className="text-gray-600 italic text-sm leading-6 pr-2">
                        {testimonials[currentTestimonial].quote}
                      </p>
                    </div>
                  </motion.div>

                  <div className="flex justify-center gap-2 mt-4">
                    {testimonials.map((_, index) => (
                      <DotIcon key={index} active={index === currentTestimonial} />
                    ))}
                  </div>
                </div>

                {/* Mobile Key Benefits Section */}
                <div className="lg:hidden mt-8 pt-8 border-t border-gray-200">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <CheckIcon />
                      <span className="text-gray-700">One plan, lifetime updates</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-gray-700">
                        <ShieldIcon />
                      </div>
                      <span className="text-gray-700">30-day money-back guarantee</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Desktop Button Section - Moved to Bottom */}
              <div className="hidden lg:block mt-auto pt-8">
                {error && (
                  <div className="text-red-600 text-sm text-center mb-3">
                    {error}
                  </div>
                )}
                
                <div className="flex flex-col items-center space-y-3">
                  {/* No Payment Due Now indicator */}
                  <div className="flex items-center justify-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M13.3333 4L6 11.3333L2.66667 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                    <span className="text-base font-medium text-gray-700">No Payment Due Now</span>
                  </div>
                  
                  <button
                    onClick={handleCheckout}
                    disabled={isLoading || shouldDisplayAsJoined}
                    className={`w-full flex items-center justify-center bg-black text-white py-4 px-5 rounded-lg font-medium transition-colors relative ${
                      isLoading || shouldDisplayAsJoined 
                        ? 'opacity-50 cursor-not-allowed' 
                        : 'hover:bg-gray-900'
                    }`}
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <Spinner size="h-5 w-5" />
                        <span>Processing...</span>
                      </div>
                    ) : (
                      <>
                        <span>Try for $0.00</span>
                        <div className="absolute right-5">
                          <ArrowRightIcon />
                        </div>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-gray-500 text-[13px] sm:text-sm text-center mt-2 h-5">
                  {isAnnual 
                    ? 'Just $20 per month (billed annually)'
                    : 'Just $25 per month (billed bi-annually)'}
                </p>
              </div>
            </div>

            {/* Right Column - Features (Hidden on mobile) */}
            <div className="hidden lg:flex p-8 flex-col">
              <div className="mb-8">
                <h2 className="text-xl font-semibold mb-6">Included Features</h2>
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">Unlimited clients and projects</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">Invoices and payments</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">Proposals and contracts</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">Calendar</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">Client portal</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">Scheduler</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">QuickBooks Online integration</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">Unlimited team members</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">No "Powered by ChatMRR"</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">Advanced reports</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <CheckIcon />
                    <span className="text-gray-700">Migration Specialist</span>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="w-full h-px bg-gray-200 mb-8"></div>

              {/* Testimonial Section */}
              <div className="mt-auto">
                <motion.div
                  key={currentTestimonial}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.5, ease: "easeInOut" }}
                  className="bg-white rounded-lg"
                >
                  <div className="flex items-center gap-4 mb-3">
                    <img
                      src={testimonials[currentTestimonial].image}
                      alt={testimonials[currentTestimonial].name}
                      className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-medium text-gray-900 truncate">{testimonials[currentTestimonial].name}</h3>
                      <p className="text-gray-500 text-sm truncate">{testimonials[currentTestimonial].role}</p>
                    </div>
                    <div className="flex-shrink-0 ml-auto">
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((star, i) => (
                          <span key={i} className="text-yellow-400">
                            {testimonials[currentTestimonial].stars >= star ? "★" : 
                             testimonials[currentTestimonial].stars === star - 0.5 ? "★" : "☆"}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="h-[48px] overflow-y-scroll overscroll-contain custom-scrollbar">
                    <p className="text-gray-600 italic text-sm leading-6 pr-2">
                      {testimonials[currentTestimonial].quote}
                    </p>
                  </div>
                </motion.div>

                <div className="flex justify-center gap-2 mt-4">
                  {testimonials.map((_, index) => (
                    <DotIcon key={index} active={index === currentTestimonial} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Update the custom scrollbar styles
const style = document.createElement('style');
style.textContent = `
  .custom-scrollbar {
    -webkit-overflow-scrolling: touch;
    overflow-y: scroll !important;
  }
  .custom-scrollbar::-webkit-scrollbar {
    width: 3px;
    height: 3px;
    display: block;
  }
  .custom-scrollbar::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.05);
    border-radius: 3px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb {
    background-color: rgba(0, 0, 0, 0.2);
    border-radius: 3px;
  }
  .custom-scrollbar::-webkit-scrollbar-thumb:hover {
    background-color: rgba(0, 0, 0, 0.3);
  }
  .custom-scrollbar {
    scrollbar-width: thin;
    scrollbar-color: rgba(0, 0, 0, 0.2) rgba(0, 0, 0, 0.05);
  }

  @keyframes swing {
    0%, 100% {
      transform: rotate(0deg);
    }
    25% {
      transform: rotate(15deg);
    }
    75% {
      transform: rotate(-15deg);
    }
  }
`;
document.head.appendChild(style);

const Paywall = () => {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-0">
        <Dashboard skipPaywallCheck={true} />
      </div>

      <div className="fixed inset-0 min-h-[200vh] bg-black/60 backdrop-blur-sm z-10"></div>

      <div className="relative z-20 w-full min-h-screen flex items-center justify-center p-4">
        <PaywallOverlay />
      </div>
    </div>
  );
};

export default Paywall; 