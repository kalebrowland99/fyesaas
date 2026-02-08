/**
 * Utilities for image optimization and lazy loading
 */

/**
 * Preloads critical images that are needed for immediate viewing
 * @param imagePaths Array of image paths to preload
 */
export const preloadCriticalImages = (imagePaths: string[]): void => {
  // Only run in browser
  if (typeof window === 'undefined') return;
  
  imagePaths.forEach(path => {
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = path;
    document.head.appendChild(link);
  });
};

/**
 * Lazy loads an image by creating a new Image object
 * This is useful when you need to load an image programmatically
 * @param src Image source URL
 * @param onLoad Optional callback when image loads
 * @param onError Optional callback when image fails to load
 */
export const lazyLoadImage = (
  src: string,
  onLoad?: () => void,
  onError?: (error: ErrorEvent) => void
): void => {
  const img = new Image();
  
  if (onLoad) {
    img.onload = onLoad;
  }
  
  if (onError) {
    img.onerror = (e) => onError(e as ErrorEvent);
  }
  
  // Set the source last to trigger loading
  img.src = src;
};

/**
 * Creates a lightweight image placeholder for faster initial rendering
 * @param width Width of the placeholder
 * @param height Height of the placeholder
 * @param color Background color (hex format)
 * @returns Data URL of a tiny SVG placeholder
 */
export const createImagePlaceholder = (
  width: number, 
  height: number, 
  color: string = '#F9F5FF'
): string => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${color}"/>
  </svg>`;
  
  // Convert SVG to base64 for use in data URL
  const base64 = btoa(svg);
  return `data:image/svg+xml;base64,${base64}`;
};

// List of critical images that should be preloaded
export const CRITICAL_IMAGES = [
  // App screenshot
  '/images/app-screenshot.webp',
  
  // Testimonial profile images
  '/images/testimonials/profile.svg',
  
  // Logo images
  '/logos/google-contacts.svg',
  '/logos/meta.svg',
  '/logos/quickbooks.svg',
  '/logos/zoom.svg',
  '/logos/zapier.svg',
  '/logos/calendly.svg',
  '/logos/google-calendar.svg',
  '/logos/chrome.svg',
  '/logos/gmail.svg',
  '/logos/flodesk.svg',
  
  // Store badges (from external sources)
  'https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg',
  'https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg',
]; 