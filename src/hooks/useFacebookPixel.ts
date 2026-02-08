import { useEffect, useRef,useState } from 'react';
import {
  addPixelNoscriptFallback,
  initFacebookPixel,
  trackPixelEvent,
} from '../utils/facebookPixel';

// Global flag to track if pixel has been initialized
let pixelInitialized = false;

/**
 * React hook to initialize and use Facebook Pixel
 * @returns Object with tracking function
 */
export const useFacebookPixel = () => {
  const initializedRef = useRef(false);
  const [isProduction, setIsProduction] = useState(false);

  useEffect(() => {
    // Only initialize once per app lifecycle
    const productionDomains = ['gummybook.com', 'www.gummybook.com'];
    const isProd = productionDomains.includes(window.location.hostname);
    setIsProduction(isProd);
    if (!pixelInitialized && !initializedRef.current) {
      // Initialize Facebook Pixel on mount
      if (isProd) {
        initFacebookPixel();
        // Add noscript fallback
        addPixelNoscriptFallback();

      pixelInitialized = true;
      initializedRef.current = true;
      }

    }
    // Initialize Facebook Pixel on mount
    
  }, []);

  return {
    /**
     * Track a custom event with Facebook Pixel
     * @param event Event name to track
     * @param params Optional event parameters
     */
    trackEvent: (event: string, params?: object) => {
      if (isProduction) {
        trackPixelEvent(event, params);
      }
    },
  };
};

export default useFacebookPixel;
