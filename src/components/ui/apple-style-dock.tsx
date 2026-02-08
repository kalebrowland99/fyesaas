import {
  HomeIcon,
  FolderIcon,
  UsersIcon,
  CalendarIcon,
  BriefcaseIcon,
  LogOutIcon
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Dock, DockIcon, DockItem, DockLabel } from './dock';
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  getFreshGoogleAccessToken,
  setGoogleServiceEnabledStatus,
  initiateGoogleLink,
  CALENDAR_READONLY_SCOPES,
  CALENDAR_EVENTS_SCOPES,
  PROFILE_SCOPES,
  resetTokenRefreshRateLimit,
  resetEdgeFunctionCircuitBreaker
} from '../../lib/googleApi';

// Navigation items data with updated order except for the sign out item
const navigationItems = [
  {
    title: 'Home',
    icon: <HomeIcon className='h-4 w-4 sm:h-5 sm:w-5 text-gray-700' />,
    href: '/',
  },
  {
    title: 'Projects',
    icon: <BriefcaseIcon className='h-4 w-4 sm:h-5 sm:w-5 text-gray-700' />,
    href: '/projects',
  },
  {
    title: 'Files',
    icon: <FolderIcon className='h-4 w-4 sm:h-5 sm:w-5 text-gray-700' />,
    href: '/files',
  },
  {
    title: 'Calendar',
    icon: <CalendarIcon className='h-4 w-4 sm:h-5 sm:w-5 text-gray-700' />,
    href: '/calendar',
  },
];

export function AppleStyleDock() {
  const navigate = useNavigate();
  const [isCalendarConnected, setIsCalendarConnected] = useState(false);
  const [isCheckingConnection, setIsCheckingConnection] = useState(true);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [lastTokenCheck, setLastTokenCheck] = useState<number>(0);
  const dockRef = useRef<HTMLDivElement>(null);

  // Debounce token checks to prevent rapid successive calls
  const TOKEN_CHECK_DEBOUNCE = 5000; // 5 seconds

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

  const checkConnection = useCallback(async (showLoading = true) => {
    const now = Date.now();
    
    // Debounce rapid successive calls
    if (now - lastTokenCheck < TOKEN_CHECK_DEBOUNCE) {
      console.log("[AppleStyleDock] Token check debounced - too soon since last check");
      return;
    }
    
    setLastTokenCheck(now);
    
    if (showLoading) {
      setIsCheckingConnection(true);
    }
    try {
      const token = await getFreshGoogleAccessToken('calendar');
      const connected = !!token;
      setIsCalendarConnected(connected);
      
      if (!connected) {
        console.log("[AppleStyleDock] No calendar token available");
      }
    } catch (error) {
      console.error("[AppleStyleDock] Error checking calendar connection:", error);
      setIsCalendarConnected(false);
    } finally {
      if (showLoading) {
        setIsCheckingConnection(false);
      }
    }
  }, [lastTokenCheck]);

  useEffect(() => {
    checkConnection();

    const handleTokenInvalid = () => {
      console.log("[AppleStyleDock] Received google_token_invalid event");
      // Don't immediately check connection again to avoid loops
      // Just update the UI state
      setIsCalendarConnected(false);
    };
    window.addEventListener('google_token_invalid', handleTokenInvalid);

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key && event.key.includes('supabase.auth.token')) {
        console.log("[AppleStyleDock] Supabase auth token changed in storage. Re-checking connection.");
        // Reset rate limits and circuit breaker when auth changes
        resetTokenRefreshRateLimit('calendar');
        resetEdgeFunctionCircuitBreaker();
        checkConnection(false);
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('google_token_invalid', handleTokenInvalid);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [checkConnection]);

  const handleSignOut = () => {
    navigate('/logout');
  };

  const handleInitiateCalendarConnectionFlow = async () => {
    if (isConnecting) return;
    setIsConnecting(true);
    console.log("[AppleStyleDock] Initiating calendar connection flow...");
    try {
      // Reset rate limits and circuit breaker when user manually initiates connection
      resetTokenRefreshRateLimit('calendar');
      resetEdgeFunctionCircuitBreaker();
      
      const { success: setStatusSuccess, error: setStatusError } = await setGoogleServiceEnabledStatus('calendar', true);
      if (!setStatusSuccess) {
        console.error("[AppleStyleDock] Failed to enable calendar service:", setStatusError);
        setIsConnecting(false);
        return;
      }
      console.log("[AppleStyleDock] Calendar service enabled. Checking token...");
      const token = await getFreshGoogleAccessToken('calendar');
      if (token) {
        setIsCalendarConnected(true);
        console.log("[AppleStyleDock] Token obtained. Navigating to /calendar.");
        navigate('/calendar');
      } else {
        console.log("[AppleStyleDock] No token. Initiating Google Link flow.");
        await initiateGoogleLink([...PROFILE_SCOPES, ...CALENDAR_READONLY_SCOPES, ...CALENDAR_EVENTS_SCOPES]);
      }
    } catch (error) {
      console.error("[AppleStyleDock] Error in calendar connection flow:", error);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleCalendarClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (isCheckingConnection || isConnecting) {
      console.log("[AppleStyleDock] Calendar click ignored: checking connection or connecting.");
      return;
    }

    // Reset rate limits and circuit breaker when user manually clicks
    resetTokenRefreshRateLimit('calendar');
    resetEdgeFunctionCircuitBreaker();

    const token = await getFreshGoogleAccessToken('calendar');
    const currentlyConnected = !!token;
    setIsCalendarConnected(currentlyConnected);

    if (currentlyConnected) {
      console.log("[AppleStyleDock] Calendar is connected. Navigating to /calendar.");
      navigate('/calendar');
    } else {
      console.log("[AppleStyleDock] Calendar not connected. Starting connection flow.");
      handleInitiateCalendarConnectionFlow();
    }
  };

  // Fast and stable spring physics
  const stableSpring = {
    mass: 0.5,
    stiffness: 80,
    damping: 15,
    restDelta: 0.01
  };

  // Responsive settings based on screen size
  const magnification = isMobile ? 65 : 90;
  const distance = isMobile ? 90 : 120;
  const panelHeight = isMobile ? 48 : 58;

  return (
    <div 
      ref={dockRef} 
      id="dock"
      className='w-full flex justify-center overflow-visible'
    >
      <div className='overflow-visible'>
        <Dock
          className='items-center py-1 px-2 overflow-visible'
          panelHeight={panelHeight}
          magnification={magnification}
          distance={distance}
          spring={stableSpring}
          isMobile={isMobile}
        >
          {/* Navigation items - clickable with proper sizing */}
          {navigationItems.map((item, idx) => (
            <a
              href={item.href}
              key={idx}
              className="no-underline mx-0.5 sm:mx-1 overflow-visible"
              onClick={item.title === 'Calendar' ? handleCalendarClick : undefined}
            >
              <DockItem
                className='aspect-square rounded-full bg-gray-100 overflow-visible shadow-sm hover:bg-gray-50 transition-colors'
              >
                <DockLabel>{item.title}</DockLabel>
                <DockIcon>{item.icon}</DockIcon>
              </DockItem>
            </a>
          ))}

          {/* Sign Out item - only show on desktop */}
          {!isMobile && (
          <div
            onClick={handleSignOut}
              className="no-underline mx-0.5 sm:mx-1 overflow-visible cursor-pointer"
          >
            <DockItem
              className='aspect-square rounded-full bg-gray-100 overflow-visible shadow-sm hover:bg-gray-50 transition-colors'
            >
              <DockLabel>Sign Out</DockLabel>
                <DockIcon><LogOutIcon className='h-4 w-4 sm:h-5 sm:w-5 text-gray-700' /></DockIcon>
            </DockItem>
          </div>
          )}
        </Dock>
      </div>
    </div>
  );
} 