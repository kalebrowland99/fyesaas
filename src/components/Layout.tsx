import React, { useState, useEffect, useRef } from 'react';
import { AppleStyleDock } from './ui/apple-style-dock';
import { PaywallOverlay } from './Paywall'; // Assuming Paywall.tsx is in the same directory
import WelcomePopup from './WelcomePopup'; // Import the new WelcomePopup
import SettingsButton from './ui/SettingsButton'; // Import the new SettingsButton
import HelpModal from './ui/HelpModal'; // Import the HelpModal
import { supabase } from '../lib/supabase';
import { useLocation, useNavigate } from 'react-router-dom';
import { trackPixelEvent } from '../utils/facebookPixel'; // Import Facebook Pixel tracking

// App configuration
export const APP_CONFIG = {
  supportEmail: 'support@chatmrr.com', // Change this to your actual support email
};

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const [showPaywall, setShowPaywall] = useState(false);
  const [checkoutJustCompleted, setCheckoutJustCompleted] = useState(false);
  const [isPresalePaidUser, setIsPresalePaidUser] = useState(false);
  const [showWelcomePopup, setShowWelcomePopup] = useState(false); // New state for WelcomePopup
  const [currentUserType, setCurrentUserType] = useState<string | null>(null); // New state for user_type
  const [showHelpModal, setShowHelpModal] = useState(false); // State for help modal
  const [isMobile, setIsMobile] = useState(false);
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null); // New state for subscription status
  const [showDock, setShowDock] = useState(true); // State for dock visibility
  const [isHoveringTop, setIsHoveringTop] = useState(false); // State for top hover
  // Add cheat mode state
  const [cheatModeActive, setCheatModeActive] = useState(() => {
    // Check localStorage for persistent cheat mode
    try {
      return localStorage.getItem('gummybook_cheat_mode') === 'true';
    } catch {
      return false;
    }
  });
  const location = useLocation();
  const navigate = useNavigate();
  
  // Use a ref to track if welcome popup was closed by user
  const welcomeClosedByUser = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastScrollY = useRef(0);

  const isOnboarding = location.pathname.includes('/onboarding');
  const isSubscriptionPage = location.pathname.includes('/subscription');
  const isDashboard = location.pathname === '/dashboard' || location.pathname === '/';

  // Sync cheat mode state across components
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'gummybook_cheat_mode') {
        const newValue = event.newValue === 'true';
        setCheatModeActive(newValue);
        console.log('Layout: Cheat mode synced from storage:', newValue);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Add key combination detection for Command+J+K
  useEffect(() => {
    const keysPressed = new Set<string>();
    
    const handleKeyDown = (event: KeyboardEvent) => {
      keysPressed.add(event.key.toLowerCase());
      
      // Check for Command+J+K combination
      const hasCmd = event.metaKey || event.ctrlKey; // metaKey for Mac, ctrlKey for Windows/Linux
      const hasJ = keysPressed.has('j');
      const hasK = keysPressed.has('k');
      
      if (hasCmd && hasJ && hasK) {
        // Toggle cheat mode
        const newCheatModeState = !cheatModeActive;
        setCheatModeActive(newCheatModeState);
        
        if (newCheatModeState) {
          console.log('🎉 Layout: Cheat mode activated! Paywalls disabled.');
          setShowPaywall(false);
        } else {
          console.log('🔒 Layout: Cheat mode deactivated! Paywalls enabled.');
        }
        
        // Persist cheat mode state in localStorage
        try {
          localStorage.setItem('gummybook_cheat_mode', newCheatModeState.toString());
        } catch (e) {
          console.error('Failed to save cheat mode to localStorage:', e);
        }
        
        // Prevent default behavior
        event.preventDefault();
      }
    };
    
    const handleKeyUp = (event: KeyboardEvent) => {
      keysPressed.delete(event.key.toLowerCase());
    };
    
    // Clear all keys when window loses focus
    const handleBlur = () => {
      keysPressed.clear();
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [cheatModeActive]);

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

  // Make dock always visible (persistent)
  useEffect(() => {
    setShowDock(true);
  }, []);

  // Handle top area hover
  const handleTopHover = (isHovering: boolean) => {
    setIsHoveringTop(isHovering);
    
    // Clear any existing timeout to prevent conflicts
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
      scrollTimeoutRef.current = null;
    }
    
    if (isHovering) {
      setShowDock(true);
    } else {
      // When leaving hover area, start the hide timer if page is scrollable
      const isPageScrollable = document.documentElement.scrollHeight > window.innerHeight;
      if (isPageScrollable) {
        scrollTimeoutRef.current = setTimeout(() => {
          // Final check to ensure we're still not hovering
          if (!isHoveringTop) {
            setShowDock(false);
          }
        }, 1000);
      }
    }
  };

  // Add handler for settings button click
  const handleSettingsClick = () => {
    setShowHelpModal(true);
  };

  // Handle closing the welcome popup
  const handleWelcomeClose = () => {
    setShowWelcomePopup(false);
    setCheckoutJustCompleted(false);
    // Mark that user explicitly closed the welcome popup
    welcomeClosedByUser.current = true;
    // Always hide paywall after welcome popup is closed
    setShowPaywall(false);
  };

  useEffect(() => {
    // Reset the closed flag when URL changes
    welcomeClosedByUser.current = false;
    
    // Check for checkout_completed in URL
    if (location.search.includes('checkout_completed=true')) {
      setCheckoutJustCompleted(true);
      setShowWelcomePopup(true);
      
      // Track purchase completion
      trackPixelEvent('Purchase', { value: 0, currency: 'USD', status: 'completed' });
      
      // Clean the URL parameter
      window.history.replaceState({}, document.title, location.pathname);
    }

    const checkUserAndPaywallStatus = async () => {
      // Suppress paywall during onboarding
      if (isOnboarding) {
        setShowPaywall(false);
        return;
      }

      // Suppress paywall if just onboarded
      if (localStorage.getItem('justOnboarded') === 'true') {
        setShowPaywall(false);
        localStorage.removeItem('justOnboarded');
        return;
      }

      // Skip paywall check if user just closed welcome popup
      if (welcomeClosedByUser.current) {
        setShowPaywall(false);
        return;
      }

      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        console.error('Layout: Error fetching session:', sessionError);
        setShowPaywall(true); // Show paywall if session fetch fails
        setCurrentUserType(null);
        setSubscriptionStatus(null);
        return;
      }

      if (session?.user) {
        // First check if user needs onboarding
        try {
          const { data: onboardingData, error: onboardingError } = await supabase
            .from('profiles')
            .select('onboarding_completed')
            .eq('id', session.user.id)
            .single();
            
          if (!onboardingError && onboardingData && onboardingData.onboarding_completed === false) {
            setShowPaywall(false);
            return; // Don't proceed with other checks
          }
        } catch (e) {
          console.error("Layout: Error checking onboarding status:", e);
          // Continue with other checks if we can't verify onboarding status
        }

        // User is logged in, check their profile for subscription/presale status
        try {
          // Use the RPC call that was originally in Dashboard.tsx
          const { data: profileStatusData, error: profileError } = await supabase
            .rpc('get_my_profile_status');

          if (profileError) {
            console.error("Layout: Error fetching profile status via RPC:", profileError);
            setShowPaywall(true);
            setCurrentUserType(null);
            setSubscriptionStatus(null);
          } else if (profileStatusData && profileStatusData.length > 0) {
            const profile = profileStatusData[0]; // RPC returns an array

            // --- BEGIN DEBUGGING LOG ---
            console.log("Layout DB Check: Profile data received:", JSON.stringify(profile, null, 2));
            // --- END DEBUGGING LOG ---

            const userTypeFromProfile = profile.user_type;
            setCurrentUserType(userTypeFromProfile || 'owner');

            // Store the subscription status
            const status = profile.status;
            setSubscriptionStatus(status);

            // --- BEGIN MODIFICATION: Check for client user type ---
            if (userTypeFromProfile === 'client') {
              console.log("Layout DB Check: User is a client. Hiding paywall overlay option.");
              setShowPaywall(false); // Clients should not see the paywall overlay
              setIsPresalePaidUser(false);
              // For clients, primary access is via project link, not subscription status
            } else {
              // --- END MODIFICATION ---

              const trialEnd = profile.trial_end ? new Date(profile.trial_end) : null;
              const now = new Date();

              // Determine access: Active subscription OR Trial that hasn't ended OR Early Bird
              const hasDirectAccess = status === 'active' || 
                (status === 'trial' && trialEnd && now < trialEnd) || 
                status === 'presale_early_bird'; // Added early bird status here
              const isPresaleUser = status === 'presale_early_bird';

              setIsPresalePaidUser(isPresaleUser);

              if (hasDirectAccess) {
                console.log(`Layout DB Check (Owner/Other): Access GRANTED. Status: ${status}, Trial End: ${trialEnd}`);
                setShowPaywall(false);
                
                // Show welcome popup for early bird users on first login
                if (isPresaleUser && !welcomeClosedByUser.current && !showWelcomePopup) {
                  console.log("Early bird user detected. Showing welcome popup.");
                  setShowWelcomePopup(true);
                }
              } else {
                console.log(`Layout DB Check (Owner/Other): Access DENIED or DEFERRED. Status: ${status}, IsPresale: ${isPresaleUser}`);
                
                // Only show paywall if welcome popup is not showing and wasn't just closed by user
                if (!showWelcomePopup && !welcomeClosedByUser.current) {
                  setShowPaywall(true);
                }
              }

              // Skip showing paywall if welcome popup is active or just closed
              if (showWelcomePopup || welcomeClosedByUser.current) {
                setShowPaywall(false);
              }
            }
          } else {
            // Profile status not found for user, or RPC returned empty array.
            // This might happen if the profile row wasn't created on signup.
            // Treat as needing paywall for safety.
            console.log("Layout DB Check: Profile status not found for user. Assuming owner, showing paywall.");
            if (!welcomeClosedByUser.current) {
              setShowPaywall(true);
            }
            setCurrentUserType('owner');
            setSubscriptionStatus(null);
          }
        } catch (rpcError) {
          console.error("Layout RPC call to get_my_profile_status failed:", rpcError);
          if (!welcomeClosedByUser.current) {
            setShowPaywall(true);
          }
          setCurrentUserType(null);
          setSubscriptionStatus(null);
        }
      } else {
        // No user session. For a protected app, this might redirect to login.
        // If parts of the app are public but some features require login/payment, 
        // you might show the paywall here too, or handle based on current route.
        // For now, if no session on a route that uses Layout, we assume paywall might be relevant.
        // setShowPaywall(true); // Example: Show paywall if not logged in.
        setShowPaywall(false); // Or true, depending on whether public pages can exist with Layout
        setCurrentUserType(null);
        setSubscriptionStatus(null);
      }
    };

    checkUserAndPaywallStatus();
  }, [location]); // Removed checkoutJustCompleted from dependency array as it caused re-runs; URL param is the trigger.

  // Additional safeguard to prevent paywall from showing if welcome popup is active
  useEffect(() => {
    if (showWelcomePopup) {
      setShowPaywall(false);
    }
  }, [showWelcomePopup]);

  // Adjust top padding based on device size and route
  const topPadding = isMobile ? 'pt-0' : 'pt-0';

  return (
    <div className="min-h-screen bg-gray-50 relative overflow-x-hidden w-full">
      {!isOnboarding && !isSubscriptionPage && (
        <div 
          className="fixed top-0 left-0 right-0 z-40 translate-y-0"
        >
          <div className="bg-white/95 backdrop-blur-md border-b border-gray-200/50 px-2 py-1 shadow-lg shadow-black/5 w-full">
          <AppleStyleDock />
          </div>
        </div>
      )}
      <div className={`${!isOnboarding && !isSubscriptionPage ? 'pt-16' : topPadding} px-1 sm:px-4 w-full mx-auto overflow-x-hidden pb-20`}>
        {children}
      </div>
      {showPaywall && !cheatModeActive && !isDashboard && !isOnboarding && currentUserType !== 'client' && !showWelcomePopup && !welcomeClosedByUser.current && (
        <PaywallOverlay
          checkoutJustCompleted={checkoutJustCompleted}
          isPresalePaidUser={isPresalePaidUser}
          subscriptionStatus={subscriptionStatus}
        />
      )}
      <WelcomePopup isOpen={showWelcomePopup} onClose={handleWelcomeClose} />
      {!isOnboarding && !isSubscriptionPage && (
      <SettingsButton onClick={handleSettingsClick} />
      )}
      <HelpModal isOpen={showHelpModal} onClose={() => setShowHelpModal(false)} />
    </div>
  );
};

export default Layout; 