import React from 'react';
import useFacebookPixel from '../hooks/useFacebookPixel';

type PixelExampleProps = {
  children: React.ReactNode;
};

/**
 * Example component that initializes Facebook Pixel
 * You can use this pattern in your layout component or _app.tsx
 */
export const PixelExample: React.FC<PixelExampleProps> = ({ children }) => {
  // Initialize Facebook Pixel
  const { trackEvent } = useFacebookPixel();
  
  // Example of tracking a custom event
  const handleButtonClick = () => {
    trackEvent('ButtonClick', { buttonName: 'example-button' });
  };

  return (
    <div>
      {/* Your app content */}
      {children}
      
      {/* Example button that triggers a custom event */}
      <button onClick={handleButtonClick}>
        Track Custom Event
      </button>
    </div>
  );
};

export default PixelExample; 