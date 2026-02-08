import React, { useEffect, useState } from 'react';

interface LandingPagePreloaderProps {
  children: React.ReactNode;
}

/**
 * Preloads all critical landing page images to prevent spinners from flashing
 * during navigation between sections
 */
const LandingPagePreloader: React.FC<LandingPagePreloaderProps> = ({ children }) => {
  const [imagesLoaded, setImagesLoaded] = useState(false);

  // List of all important images to preload
  const imagesToPreload = [
    // App screenshot
    '/images/app-screenshot.webp',
    
    // Testimonial profile images
    '/images/testimonials/profile.svg',
    
    // Logo images - add your actual paths here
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
    
    // Store badges
    'https://upload.wikimedia.org/wikipedia/commons/3/3c/Download_on_the_App_Store_Badge.svg',
    'https://upload.wikimedia.org/wikipedia/commons/7/78/Google_Play_Store_badge_EN.svg',
  ];

  useEffect(() => {
    // Set a maximum time to wait regardless of image loading
    const maxWaitTimeout = setTimeout(() => {
      setImagesLoaded(true);
    }, 2000);

    // Preload all images in parallel
    let loadedCount = 0;
    const totalImages = imagesToPreload.length;

    // Skip preloading if we've already loaded images or running in SSR
    if (typeof window === 'undefined' || imagesLoaded) {
      clearTimeout(maxWaitTimeout);
      return;
    }

    imagesToPreload.forEach(src => {
      const img = new Image();
      img.src = src;
      
      const handleLoad = () => {
        loadedCount++;
        if (loadedCount === totalImages) {
          clearTimeout(maxWaitTimeout);
          setImagesLoaded(true);
        }
      };

      img.onload = handleLoad;
      img.onerror = handleLoad; // Count errors as "loaded" to avoid blocking the UI
    });

    return () => {
      clearTimeout(maxWaitTimeout);
    };
  }, []);

  return (
    <>
      {/* Simple fade-in effect when images are loaded */}
      <div 
        style={{ 
          opacity: imagesLoaded ? 1 : 0,
          transition: 'opacity 0.5s ease-in-out',
        }}
      >
        {children}
      </div>
      
      {/* Optional loading indicator that only shows if loading takes more than 300ms */}
      {!imagesLoaded && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            animation: 'fadeIn 0.3s forwards',
          }}
        >
          <div className="text-center">
            <div className="font-bold text-[32px]">
              ChatMRR
            </div>
            <div className="h-1 w-32 bg-gray-200 mx-auto mt-2 rounded-full overflow-hidden">
              <div 
                className="h-full bg-[#6B46FF] rounded-full"
                style={{ 
                  width: '70%', 
                  animation: 'loadingBar 1.5s infinite'
                }}
              ></div>
            </div>
          </div>
          
          <style>
            {`
              @keyframes fadeIn {
                from { opacity: 0; }
                to { opacity: 1; }
              }
              
              @keyframes loadingBar {
                0% { transform: translateX(-100%); }
                100% { transform: translateX(100%); }
              }
            `}
          </style>
        </div>
      )}
    </>
  );
};

export default LandingPagePreloader; 