import React, { useEffect, useRef, useState } from 'react';

interface DinoGameProps {
  onClose: () => void;
}

const DinoGame: React.FC<DinoGameProps> = ({ onClose }) => {
  const gameContainerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [iframeLoaded, setIframeLoaded] = useState(false);

  // More aggressive focus method
  const focusIframe = () => {
    if (iframeRef.current) {
      iframeRef.current.focus({ preventScroll: true });
      
      // Try to directly interact with the iframe content
      try {
        const contentWindow = iframeRef.current.contentWindow;
        if (contentWindow) {
          contentWindow.focus();
        }
      } catch (e) {
        console.log("Could not focus iframe window directly");
      }
    }
  };

  // Handle iframe load event
  const handleIframeLoad = () => {
    setIframeLoaded(true);
    // Attempt to focus immediately after load
    focusIframe();
    
    // And again after a delay to ensure it works
    setTimeout(focusIframe, 100);
    setTimeout(focusIframe, 300);
  };

  useEffect(() => {
    if (iframeLoaded) {
      // Create multiple focus attempts with increasing delays
      const focusIntervals = [100, 200, 500, 1000, 1500].map(delay => 
        setTimeout(focusIframe, delay)
      );
      
      // Set up an interval to keep checking focus
      const focusChecker = setInterval(() => {
        if (document.activeElement !== iframeRef.current) {
          focusIframe();
        }
      }, 1000);
      
      // Handle key events globally
      const handleKeyDown = (e: KeyboardEvent) => {
        // Always prevent default for Space to avoid page scrolling
        if (e.code === 'Space') {
          e.preventDefault();
          focusIframe();
        }
        
        // Close the game when user presses Escape or Backspace
        if (e.code === 'Escape' || e.code === 'Backspace') {
          e.preventDefault();
          onClose();
        }
      };
      
      // Add event listener to the document
      document.addEventListener('keydown', handleKeyDown, { capture: true });
      
      // Clean up
      return () => {
        document.removeEventListener('keydown', handleKeyDown, { capture: true });
        focusIntervals.forEach(clearTimeout);
        clearInterval(focusChecker);
      };
    }
  }, [onClose, iframeLoaded]);

  return (
    <div 
      ref={gameContainerRef}
      className="w-full flex flex-col items-center p-0 m-0 relative"
      style={{ lineHeight: 1 }}
      tabIndex={-1}
      onClick={focusIframe}
    >
      <div className="w-full flex items-center justify-between mb-0 mt-0 pt-0 pl-6 pr-6">
        <button 
          onClick={onClose}
          className="text-2xl bg-transparent border-none cursor-pointer hover:opacity-80 transition-opacity"
          aria-label="Back"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
            <path d="M19 12H5M12 19l-7-7 7-7"/>
          </svg>
        </button>
        
        <div className="text-xs text-gray-600">
          Don't be so hard on yourself 🦖
        </div>
        
        <div className="w-12"></div> {/* Spacer for alignment */}
      </div>
      
      <div 
        className="w-full overflow-hidden mt-0" 
        onClick={focusIframe}
        style={{ height: '150px', position: 'relative' }}
      >
        <div style={{ 
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          overflow: 'hidden'
        }}>
          <iframe
            ref={iframeRef}
            src="https://wayou.github.io/t-rex-runner/" 
            className="w-full border-0" 
            height="150"
            title="T-Rex Runner Game"
            tabIndex={0}
            sandbox="allow-same-origin allow-scripts"
            scrolling="no"
            style={{ 
              transform: 'scale(0.85)',
              transformOrigin: 'top center',
              pointerEvents: 'auto',
              marginTop: '-2px',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0
            }}
            onLoad={handleIframeLoad}
          />
        </div>
      </div>
    </div>
  );
};

export default DinoGame; 