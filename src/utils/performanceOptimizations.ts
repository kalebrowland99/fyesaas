/**
 * Performance optimization utilities
 */

// No global interface augmentation to avoid conflicts
// We'll use type assertions instead

/**
 * Schedules a task to run during browser idle time
 * @param callback Function to execute during idle time
 * @param options Options for requestIdleCallback
 */
export const scheduleIdleTask = (
  callback: () => void,
  options?: { timeout: number }
): number => {
  // Check if requestIdleCallback is available
  if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
    // Use type assertion to avoid TypeScript issues
    const requestIdleCallback = (window as any).requestIdleCallback;
    return requestIdleCallback(callback, options);
  } 
  // Fallback to setTimeout - use type assertion to match return type
  return setTimeout(callback, 1) as unknown as number;
};

/**
 * Cancels a previously scheduled idle task
 * @param id Task ID returned by scheduleIdleTask
 */
export const cancelIdleTask = (id: number): void => {
  if (typeof window !== 'undefined' && 'cancelIdleCallback' in window) {
    const cancelIdleCallback = (window as any).cancelIdleCallback;
    cancelIdleCallback(id);
  } else {
    clearTimeout(id);
  }
};

/**
 * Performs component preloading during idle time
 * @param imports Array of dynamic imports to preload
 */
export const preloadComponentsOnIdle = (
  imports: Array<() => Promise<any>>
): void => {
  scheduleIdleTask(() => {
    imports.forEach(importFn => {
      // Preload the component in the background
      importFn().catch(() => {
        // Silently catch errors - this is just preloading
      });
    });
  });
};

/**
 * Adds font loading optimization
 * Uses the Font Loading API with fallback
 */
export const optimizeFontLoading = (
  fontFamily: string,
  url: string,
  descriptors: FontFaceDescriptors = {}
): Promise<void> => {
  return new Promise((resolve) => {
    // Check if the Font Loading API is supported
    if (typeof window !== 'undefined' && 'FontFace' in window) {
      const font = new FontFace(fontFamily, `url(${url})`, descriptors);
      
      font.load()
        .then((loadedFace) => {
          // Add the loaded font to the document
          document.fonts.add(loadedFace);
          resolve();
        })
        .catch(() => {
          // Fallback to traditional loading
          resolve();
        });
    } else {
      // Fallback for browsers without Font Loading API
      resolve();
    }
  });
};

/**
 * Defers non-critical JavaScript execution
 * @param callback Function containing non-critical code
 */
export const deferNonCriticalCode = (callback: () => void): void => {
  if (typeof document !== 'undefined') {
    if (document.readyState === 'complete') {
      scheduleIdleTask(callback);
    } else {
      window.addEventListener('load', () => {
        scheduleIdleTask(callback);
      });
    }
  }
};

/**
 * Prefetches a page when a link is hovered or focused
 * @param url The URL to prefetch
 */
export const prefetchOnHover = (url: string): void => {
  if (typeof document !== 'undefined') {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = url;
    document.head.appendChild(link);
  }
}; 