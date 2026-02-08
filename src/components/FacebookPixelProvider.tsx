import React, { ReactNode } from 'react';
import useFacebookPixel from '../hooks/useFacebookPixel';
import { useLocation } from 'react-router-dom';

interface FacebookPixelProviderProps {
  children: ReactNode;
}

/**
 * Facebook Pixel Provider Component
 * 
 * This component initializes the Facebook Pixel tracking and automatically
 * tracks page views when the route changes.
 */
const FacebookPixelProvider: React.FC<FacebookPixelProviderProps> = ({ children }) => {
  const { trackEvent } = useFacebookPixel();
  const location = useLocation();

  // Track page views when the route changes
  React.useEffect(() => {
    // Track a PageView on route change
    trackEvent('PageView');
  }, [location.pathname, trackEvent]);

  return <>{children}</>;
};

export default FacebookPixelProvider; 