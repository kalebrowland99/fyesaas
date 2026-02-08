import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom'; // Updated import
import DinoGame from '../DinoGame'; // Adjust path as needed
import DinosaurPeek from '../DinosaurPeek'; // Adjust path as needed
import { User } from '../../../types'; // Adjust path as needed
import { PaywallPopup } from '../PaywallPopup'; // Changed to named import
import { PaywallOverlay } from '../../Paywall'; // Import PaywallOverlay
import Avatar from '../../common/Avatar';
import { LogOutIcon, HelpCircle } from 'lucide-react';
import introJs from 'intro.js';
import 'intro.js/introjs.css';
import { supabase } from '../../../lib/supabase';

interface DashboardHeaderProps {
  user: User | null;
  formattedDate: string;
  subscriptionStatus?: string | null;
  trialEndDate?: Date | null;
}

// Add module-level variable to prevent multiple tour instances
let tourRunning = false;

const DashboardHeader: React.FC<DashboardHeaderProps> = ({ user, formattedDate, subscriptionStatus, trialEndDate }) => {
  const [isDinoGameActive, setIsDinoGameActive] = useState(false);
  const [isPaywallPopupOpen, setIsPaywallPopupOpen] = useState(false); // Added state for PaywallPopup
  const [isPaywallOverlayOpen, setIsPaywallOverlayOpen] = useState(false); // Added state for PaywallOverlay
  const [isMobile, setIsMobile] = useState(false);
  const [isTourActive, setIsTourActive] = useState(false);
  const [tourInitializing, setTourInitializing] = useState(false); // Prevent double initialization
  const [currentTourStep, setCurrentTourStep] = useState(0); // Track current tour step
  // Add cheat mode state
  const [cheatModeActive, setCheatModeActive] = useState(() => {
    // Check localStorage for persistent cheat mode
    try {
      return localStorage.getItem('gummybook_cheat_mode') === 'true';
    } catch {
      return false;
    }
  });
  // Add toast state for DashboardHeader
  const [showToast, setShowToast] = useState(false);
  const [toastText, setToastText] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const navigate = useNavigate(); // Initialize useNavigate

  // Sync cheat mode state across components
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'gummybook_cheat_mode') {
        const newValue = event.newValue === 'true';
        setCheatModeActive(newValue);
        console.log('DashboardHeader: Cheat mode synced from storage:', newValue);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Effect to automatically hide toast after a delay
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (showToast && toastText) {
      timer = setTimeout(() => {
        setShowToast(false);
        setToastText(null);
      }, 3000); // Hide after 3 seconds
    }
    return () => {
      clearTimeout(timer);
    };
  }, [showToast, toastText]);

  // Check if viewport is mobile width
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    
    // Check initially
    checkMobile();
    
    // Add resize listener
    window.addEventListener('resize', checkMobile);
    
    // Cleanup
    return () => {
      window.removeEventListener('resize', checkMobile);
    };
  }, []);

  // Check if tour should be automatically started
  useEffect(() => {
    const checkAndStartTour = async () => {
      // Don't start if tour is already active, initializing, or paywall is open
      if (!user?.id || isTourActive || tourInitializing || isPaywallOverlayOpen) {
        console.log('🚫 Skipping tour check:', { isTourActive, tourInitializing, isPaywallOverlayOpen });
        return;
      }
      
      console.log('🔍 Checking tour conditions...', { isTourActive, tourInitializing });
      
      setTourInitializing(true); // Prevent concurrent initialization
      
      try {
        const { data: profileData, error } = await supabase
          .from('profiles')
          .select('should_start_tour, tour_completed, onboarding_completed')
          .eq('id', user.id)
          .single();
          
        if (!error && profileData) {
          const hasActiveSubscription = subscriptionStatus === 'active' || subscriptionStatus === 'presale_early_bird';
          
          console.log('📊 Database data:', profileData, { hasActiveSubscription });
          
          // **PRIORITY 1**: If tour is completed and no subscription → PAYWALL (no tour)
          if (profileData.tour_completed && !hasActiveSubscription && !cheatModeActive) {
            console.log('🎯 Showing paywall: tour completed, no active subscription');
            setIsPaywallOverlayOpen(true);
            setTourInitializing(false);
            return; // Exit early - paywall takes priority over tour
          }
          
          // **PRIORITY 2**: If onboarding completed but tour not completed and no subscription → TOUR
          if (profileData.onboarding_completed && !profileData.tour_completed && !hasActiveSubscription) {
            console.log('🎯 Starting tour: onboarding completed, tour not completed, no active subscription');
            // Add small delay to ensure stable state after navigation
            setTimeout(() => {
              startTour();
            }, 100);
            return; // Exit early
          } 
          
          // **PRIORITY 3**: Legacy support for explicit should_start_tour flag
          if (!profileData.onboarding_completed && profileData.should_start_tour === true) {
            console.log('🎯 Starting tour: should_start_tour flag is true (legacy)');
            setTimeout(() => {
              startTour();
            }, 100);
            return; // Exit early
          }
          
          // No tour conditions met
          setTourInitializing(false);
        } else {
          // Database error - fallback to localStorage ONLY if database completely failed
          console.log('⚠️ Database error, checking localStorage fallback:', error);
          
          const onboardingCompleted = localStorage.getItem('gummybook_onboarding_completed') === 'true';
          const tourCompleted = localStorage.getItem('gummybook_tour_completed') === 'true';
          const shouldStartTour = localStorage.getItem('gummybook_should_start_tour') === 'true';
          const hasActiveSubscription = subscriptionStatus === 'active' || subscriptionStatus === 'presale_early_bird';
          
          console.log('📊 localStorage data:', { onboardingCompleted, tourCompleted, shouldStartTour, hasActiveSubscription });
          
          // **PRIORITY 1**: Tour completed + no subscription → PAYWALL
          if (tourCompleted && !hasActiveSubscription && !cheatModeActive) {
            console.log('🎯 Showing paywall (localStorage): tour completed, no active subscription');
            setIsPaywallOverlayOpen(true);
            setTourInitializing(false);
            return;
          }
          
          // **PRIORITY 2**: Onboarding completed + tour not completed → TOUR
          if (onboardingCompleted && !tourCompleted && !hasActiveSubscription) {
            console.log('🎯 Starting tour (localStorage): onboarding completed, tour not completed, no active subscription');
            setTimeout(() => {
              startTour();
            }, 100);
            return;
          }
          
          // **PRIORITY 3**: Legacy flag → TOUR
          if (!onboardingCompleted && shouldStartTour) {
            console.log('🎯 Starting tour (localStorage): should_start_tour flag is true (legacy)');
            setTimeout(() => {
              startTour();
            }, 100);
            return;
          }
          
          // No conditions met
          setTourInitializing(false);
        }
      } catch (error) {
        console.error('❌ Error checking tour status:', error);
        setTourInitializing(false); // Reset flag on error
      }
    };
    
    checkAndStartTour();
  }, [user?.id, subscriptionStatus, cheatModeActive, isPaywallOverlayOpen]); // Added paywall state to prevent conflicts

  // Get time-based greeting and emoji
  const getTimeBasedGreeting = () => {
    const hour = new Date().getHours();

    if (hour >= 5 && hour < 12) {
      return {
        greeting: "Good morning",
        emoji: "☕️",
        includeName: true
      };
    } else if (hour >= 12 && hour < 18) {
      return {
        greeting: "Good afternoon",
        emoji: "🌤️",
        includeName: true
      };
    } else {
      return {
        greeting: "Late night grind",
        emoji: "🌙",
        includeName: false
      };
    }
  };

  const { greeting, emoji, includeName } = getTimeBasedGreeting();

  const handleDinoGameToggle = (isGameActive: boolean) => {
    setIsDinoGameActive(isGameActive);
  };

  const getTrialStatusMessage = () => {
    if (subscriptionStatus === 'trial' && trialEndDate) {
      const now = new Date();
      const diffTime = trialEndDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays > 1) {
        return `${diffDays} days left in trial`;
      } else if (diffDays === 1) {
        return `1 day left in trial`;
      } else if (diffDays === 0) {
        return `Trial ends today`;
      } else {
        return `Trial expired`;
      }
    } else if (subscriptionStatus === 'expired') {
      return 'Trial expired';
    } else if (subscriptionStatus === 'active' || subscriptionStatus === 'presale_early_bird') {
      return null; // Or a message like "Pro Plan Active"
    }
    // Default or if status is unknown
    return null; // Removed "Check out our plans" fallback
  };

  const trialMessage = getTrialStatusMessage();

  const handleUpgradeClick = () => {
    if (!cheatModeActive) {
      setIsPaywallPopupOpen(true);
    }
  };

  const handleViewMyPlanClick = () => {
    // Navigate to subscription page instead of opening the paywall
    navigate('/subscription');
  };

  const handleAvatarClick = () => {
    navigate('/profile'); // Navigate to /profile
  };

  const handleLogout = () => {
    navigate('/logout'); // Navigate to logout
  };

  const startTour = () => {
    const isMobileDevice = window.innerWidth < 640;
    console.log('🎯 startTour called, setting states...', { isMobile: isMobileDevice });
    
    // Additional guard to prevent multiple tour starts
    if (isTourActive || tourInitializing) {
      console.log('⚠️ Tour already active or initializing, aborting startTour');
      return;
    }
    
    // Add a guard to prevent multiple concurrent tour initializations
    if (tourRunning) {
      console.log('⚠️ Tour already running globally, aborting startTour');
      return;
    }
    
    // Set global flag to prevent concurrent tours
    tourRunning = true;
    
    // Check if required DOM elements exist
    const requiredElements = [
      '.new-project-button',
      '.new-invoice-button', 
      '.new-contract-button',
      '.new-schedule-button',
      '.new-form-button',
      '.connect-stripe-button'
    ];
    
    const missingElements = requiredElements.filter(selector => !document.querySelector(selector));
    if (missingElements.length > 0) {
      console.log('⚠️ Required DOM elements not found, delaying tour:', missingElements);
      setTourInitializing(false);
      tourRunning = false; // Reset global flag
      // Retry after a short delay
      setTimeout(() => {
        if (!isTourActive && !tourInitializing) {
          startTour();
        }
      }, 1000);
      return;
    }
    
    setIsTourActive(true);
    setTourInitializing(false); // Reset initializing flag
    setCurrentTourStep(0);
    const tour = introJs();
    let currentStepIndex = 0;

    // Detect iOS 18 for specific workarounds
    const isIOS18 = /iPad|iPhone|iPod/.test(navigator.userAgent) && 
                   /Version\/17|Version\/18/.test(navigator.userAgent);

    // Build steps array, conditionally including Carl step
    const steps = [
      {
        intro: `👋 Welcome to your dashboard! Let me show you around.`
      },
      ...(!isMobileDevice ? [
        {
          element: document.querySelector('.dino-game') as HTMLElement,
          intro: `<strong>So, this is Carl!</strong><br /><br />If your leads and tasks are turning you into a robot, click Carl for a mini-game, guaranteed to make you human again. Results may vary, but you definitely deserve it!`
        }
      ] : []),
      {
        element: document.querySelector('.new-project-button') as HTMLElement,
        intro: `<strong>Creating a project acts like a bridge connecting you and your client.</strong><br /><br /> It's like a control panel for the whole job. You'll see the status of work, payments, and contracts here.`
      },
      {
        element: document.querySelector('.new-invoice-button') as HTMLElement,
        intro: `<strong>This lets you ask your client to pay you.</strong><br /><br /> It's pretty self-explanatory—you just add what they owe and send it in one easy step. We'll touch on this on the last step.`
      },
      {
        element: document.querySelector('.new-contract-button') as HTMLElement,
        intro: `<strong>Create and send contracts for client signatures.</strong><br /><br /> Add your logo and customize the design exactly how you want.`
      },
      {
        element: document.querySelector('.new-schedule-button') as HTMLElement,
        intro: `<strong>Set up important appointments—whether online or in person.</strong><br /><br />You can even connect with Zoom, Google Meet, and more for easy virtual meetings.`
      },
      {
        element: document.querySelector('.new-form-button') as HTMLElement,
        intro: `<strong>This lets you collect Q&A from your clients.</strong> <br /><br />You can send the form as a link or even embed it on your website. If someone fills it out, their name will show up in your leads box.`
      },
      {
        element: document.querySelector('.connect-stripe-button') as HTMLElement,
        intro: `<strong>First things first, set up your payments!</strong><br /><br />We'll connect this to your contracts, forms, and every feature built to make your life easier. <br /><br />🚨 Nothing works without it! 🚨`
      }
    ];

    // Find the Connect Stripe step index
    const connectStripeStepIndex = steps.length - 1; // It's the last step

    tour.setOptions({
      steps,
      exitOnOverlayClick: false,
      showStepNumbers: false,
      showBullets: true,
      showProgress: true,
      disableInteraction: false,
      tooltipClass: 'customTooltip'
    });

    /* TEMPORARILY DISABLED TO DEBUG CLICK ISSUES
    // iOS 18 Fix: Force tooltip refresh and positioning
    const forceTooltipRefresh = () => {
      if (isIOS18) {
        setTimeout(() => {
          const tooltip = document.querySelector('.introjs-tooltip') as HTMLElement;
          
          if (tooltip) {
            // Minimal fix: just force a repaint without aggressive DOM manipulation
            tooltip.style.webkitTransform = 'translateZ(0)';
            tooltip.style.transform = 'translateZ(0)';
            
            // Force repaint with minimal interference
            const display = tooltip.style.display;
            tooltip.style.display = 'none';
            tooltip.offsetHeight; // Force reflow
            tooltip.style.display = display || 'block';
          }
        }, 100);
      }
    };
    */

    // Add step change handler
    tour.onafterchange(() => {
      currentStepIndex++;
      setCurrentTourStep(currentStepIndex);
      
      // Apply iOS 18 fix after each step change
      // forceTooltipRefresh(); // TEMPORARILY DISABLED
      
      // Disable Connect Stripe button interaction during its step
      const connectStripeButton = document.querySelector('.connect-stripe-button') as HTMLElement;
      if (connectStripeButton) {
        if (currentStepIndex === connectStripeStepIndex) {
          connectStripeButton.style.pointerEvents = 'none';
          connectStripeButton.style.opacity = '0.6';
        } else {
          connectStripeButton.style.pointerEvents = 'auto';
          connectStripeButton.style.opacity = '1';
        }
      }
    });

    // Handle next button click for Connect Stripe step
    tour.onbeforechange(() => {
      // If we're on the Connect Stripe step, just disable the button interaction
      // but let the tour continue normally
      if (currentStepIndex === connectStripeStepIndex) {
        const connectStripeButton = document.querySelector('.connect-stripe-button') as HTMLElement;
        if (connectStripeButton) {
          connectStripeButton.style.pointerEvents = 'none';
          connectStripeButton.style.opacity = '0.6';
        }
      }
      return true; // Allow normal step progression
    });

    tour.onexit(() => {
      setIsTourActive(false);
      setTourInitializing(false); // Reset initializing flag
      setCurrentTourStep(0);
      currentStepIndex = 0;
      tourRunning = false; // Reset global flag
      
      // Re-enable the Connect Stripe button when tour exits
      const connectStripeButton = document.querySelector('.connect-stripe-button') as HTMLElement;
      if (connectStripeButton) {
        connectStripeButton.style.pointerEvents = 'auto';
        connectStripeButton.style.opacity = '1';
      }
      
      // Clear should_start_tour flag if user exits early
      const clearTourFlag = async () => {
        if (user?.id) {
          try {
            await supabase
              .from('profiles')
              .update({
                should_start_tour: false, // Remove the auto-start flag
                updated_at: new Date().toISOString()
              })
              .eq('id', user.id);
          } catch (error) {
            console.error('Error clearing tour flag:', error);
            // Fallback to localStorage
            localStorage.setItem('gummybook_should_start_tour', 'false');
          }
        }
        // Also clear localStorage as backup
        localStorage.setItem('gummybook_should_start_tour', 'false');
      };
      clearTourFlag();
    });

    tour.oncomplete(() => {
      setIsTourActive(false);
      setTourInitializing(false); // Reset initializing flag
      setCurrentTourStep(0);
      currentStepIndex = 0;
      tourRunning = false; // Reset global flag
      
      // Re-enable the Connect Stripe button when tour completes
      const connectStripeButton = document.querySelector('.connect-stripe-button') as HTMLElement;
      if (connectStripeButton) {
        connectStripeButton.style.pointerEvents = 'auto';
        connectStripeButton.style.opacity = '1';
      }
      
      // Mark tour as completed in database
      const markTourCompleted = async () => {
        if (user?.id) {
          try {
            await supabase
              .from('profiles')
              .update({
                tour_completed: true,
                should_start_tour: false, // Remove the auto-start flag
                updated_at: new Date().toISOString()
              })
              .eq('id', user.id);
          } catch (error) {
            console.error('Error marking tour as completed:', error);
            // Fallback to localStorage
            localStorage.setItem('gummybook_tour_completed', 'true');
            localStorage.setItem('gummybook_should_start_tour', 'false');
          }
        }
        // Also set localStorage as backup
        localStorage.setItem('gummybook_tour_completed', 'true');
        localStorage.setItem('gummybook_should_start_tour', 'false');
      };
      markTourCompleted();
      
      // Show paywall ONLY after tour completion (not during Stripe step)
      if (!(subscriptionStatus === 'active' || subscriptionStatus === 'presale_early_bird')) {
        if (!cheatModeActive) {
          // Show the PaywallOverlay after tour completion
          setIsPaywallOverlayOpen(true);
        } else {
          // If cheat mode is active, show a friendly message instead
          setToastText({ 
            type: 'success', 
            message: '🎉 Tour complete! Normally a paywall would appear, but cheat mode is active.' 
          });
          setShowToast(true);
        }
      }
    });

    tour.start();
    
    // Apply iOS 18 fix for initial tooltip
    /* TEMPORARILY DISABLED
    if (isIOS18) {
      forceTooltipRefresh();
    }
    */
  };

  return (
    <div
      className="bg-gray-50 px-3 sm:px-6 py-3 sm:py-6 relative overflow-hidden"
      style={{ minHeight: isMobile ? '130px' : '140px', height: isMobile ? 'auto' : '180px' }}
    >
      <AnimatePresence mode="wait">
        {isDinoGameActive ? (
          <motion.div
            key="dino-game"
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="absolute inset-0 w-full"
          >
            <DinoGame onClose={() => setIsDinoGameActive(false)} />
          </motion.div>
        ) : (
          <motion.div
            key="header-content"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="flex flex-col sm:flex-row justify-between items-center sm:items-start w-full"
          >
            <div className="flex items-center gap-3 sm:gap-4 flex-1">
              <div className="text-4xl sm:text-6xl hidden sm:block">
                {emoji}
              </div>
              <div className="flex flex-col">
                <div className="flex justify-between items-center">
                  <div className="text-gray-600 text-xs sm:text-sm hidden sm:block">
                    {formattedDate}
                  </div>
                </div>
                <h1 className="text-xl sm:text-3xl font-bold mt-1 sm:mt-2 flex items-center gap-2 hidden sm:block">
                  {greeting}{includeName ? `, ${user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'User'}` : ''}
                </h1>
                <p className="text-gray-600 text-sm mt-1 hidden sm:block">
                  Sending you good vibes and cha-chings.
                </p>
              </div>
            </div>
            <div className="flex flex-col items-center sm:items-end flex-shrink-0 mt-0 sm:mt-0 sm:ml-4 relative z-20">
              <div className="flex items-center justify-center sm:justify-end w-full">
              {user && (
                <div className="mt-0 relative">
                  <Avatar
                      avatarUrl={user.avatarUrl}
                      displayName={user.displayName}
                      email={user.email}
                      size={isMobile ? "xl" : "lg"}
                      onClick={handleAvatarClick}
                  />
                  {/* Cheat mode indicator */}
                  {cheatModeActive && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1 -right-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full font-bold shadow-lg"
                      title="Cheat mode active - paywalls disabled"
                    >
                      🎮
                    </motion.div>
                  )}
                </div>
              )}
              </div>
              {!isMobile && (
                <button
                  onClick={() => {
                    if (!isTourActive && !tourInitializing) {
                      startTour();
                    }
                  }}
                  disabled={isTourActive || tourInitializing}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 mt-2 relative z-20 ${
                    isTourActive || tourInitializing 
                      ? 'text-gray-400 bg-gray-100 cursor-not-allowed' 
                      : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <HelpCircle className="w-5 h-5" />
                  {tourInitializing ? 'Starting tour...' : 'Take the tour'}
                </button>
              )}
              {trialMessage && (
                <div className="text-gray-600 text-xs mb-1 whitespace-nowrap bg-white/70 backdrop-blur-sm px-2 py-1 rounded-md shadow mt-0 sm:mt-0">
                  {trialMessage}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="hidden sm:block">
        <DinosaurPeek onGameToggle={handleDinoGameToggle} isGameActive={isDinoGameActive} isTourActive={isTourActive} />
      </div>

      {isPaywallPopupOpen && !cheatModeActive && (
        <PaywallPopup
          onClose={() => setIsPaywallPopupOpen(false)}
          subscriptionStatus={subscriptionStatus}
        />
      )}

      {isPaywallOverlayOpen && !cheatModeActive && (
        <PaywallOverlay
          subscriptionStatus={subscriptionStatus}
        />
      )}

      {showToast && toastText && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.3 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.5 }}
          transition={{ duration: 0.3 }}
          className={`fixed bottom-4 right-4 px-4 py-2 rounded-lg shadow-lg z-50 ${
            toastText.type === 'success' ? 'bg-green-600' : 
            toastText.type === 'error' ? 'bg-red-600' : 'bg-blue-600'
          } text-white`}
        >
          {toastText.message}
        </motion.div>
      )}

      <div className="flex justify-between items-center mb-3 sm:mb-6 relative z-10">
        <div className={`flex ${isMobile ? 'flex-col items-center w-full' : 'items-center justify-end'}`}>
          {isMobile && (
            <button
              onClick={() => {
                if (!isTourActive && !tourInitializing) {
                  startTour();
                }
              }}
              disabled={isTourActive || tourInitializing}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 mt-2 relative z-20 ${
                isTourActive || tourInitializing 
                  ? 'text-gray-400 bg-gray-100 cursor-not-allowed' 
                  : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
              }`}
            >
              <HelpCircle className="w-5 h-5" />
              {tourInitializing ? 'Starting tour...' : 'Take the tour'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardHeader; 