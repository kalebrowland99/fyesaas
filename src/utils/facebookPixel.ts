/**
 * Facebook Pixel integration utilities
 */

declare global {
  interface Window {
    fbq: any;
    _fbq: any;
    _fbqInitialized?: boolean; // Flag to track initialization
  }
}

const PIXEL_ID = '491252887351262';

/**
 * Initialize Facebook Pixel
 */
export const initFacebookPixel = (): void => {
  if (typeof window === 'undefined') return;

  // Skip if already initialized
  if (window.fbq && window._fbqInitialized) return;
  
  window.fbq = function() {
    window.fbq.callMethod ? 
      window.fbq.callMethod.apply(window.fbq, arguments) : 
      window.fbq.queue.push(arguments);
  };

  if (!window._fbq) window._fbq = window.fbq;
  window.fbq.push = window.fbq;
  window.fbq.loaded = true;
  window.fbq.version = '2.0';
  window.fbq.queue = [];

  // Load the script only if not already loaded
  if (!document.querySelector('script[src*="fbevents.js"]')) {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    
    const firstScript = document.getElementsByTagName('script')[0];
    if (firstScript && firstScript.parentNode) {
      firstScript.parentNode.insertBefore(script, firstScript);
    } else {
      document.head.appendChild(script);
    }
  }

  // Initialize with pixel ID only once
  if (!window._fbqInitialized) {
    window.fbq('init', PIXEL_ID);
    
    // Track page view by default only once
    window.fbq('track', 'PageView');
    
    // Mark as initialized
    window._fbqInitialized = true;
  }
};

/**
 * Track a custom event with Facebook Pixel
 * @param event The event name to track
 * @param params Optional event parameters
 */
export const trackPixelEvent = (event: string, params?: object): void => {
  if (typeof window === 'undefined' || !window.fbq) return;
  
  window.fbq('track', event, params);
};

/**
 * Add Facebook Pixel noscript fallback
 * This should be called once in your app's layout/root component
 */
export const addPixelNoscriptFallback = (): void => {
  if (typeof window === 'undefined') return;
  
  const noscript = document.createElement('noscript');
  const img = document.createElement('img');
  
  img.height = 1;
  img.width = 1;
  img.style.display = 'none';
  img.src = `https://www.facebook.com/tr?id=${PIXEL_ID}&ev=PageView&noscript=1`;
  
  noscript.appendChild(img);
  document.body.appendChild(noscript);
}; 