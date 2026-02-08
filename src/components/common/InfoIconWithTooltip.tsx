import React, { useRef, useEffect, useState } from 'react';
import { Info } from 'lucide-react';

interface InfoIconWithTooltipProps {
  tooltipText: string;
}

const InfoIconWithTooltip: React.FC<InfoIconWithTooltipProps> = ({ tooltipText }) => {
  const tooltipRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLDivElement>(null); // Ref for the icon itself
  const [dynamicStyles, setDynamicStyles] = useState({});

  useEffect(() => {
    const calculatePosition = () => {
      if (tooltipRef.current && iconRef.current) {
        const tooltipRect = tooltipRef.current.getBoundingClientRect();
        const viewportWidth = window.innerWidth;

        let newLeft = '50%'; // Default: centered relative to parent
        let newTransform = '-translate-x-1/2'; // Default: centered
        let marginRight = '0px';

        // Check viewport collisions
        if (tooltipRect.left < 0) {
          newLeft = '0%';
          newTransform = 'translateX(0%)';
          marginRight = '8px';
        } else if (tooltipRect.right > viewportWidth) {
          newLeft = '100%';
          newTransform = 'translateX(-100%)';
        }
        setDynamicStyles({ left: newLeft, transform: newTransform, marginRight });
      }
    };

    // Calculate position on hover (when tooltip becomes visible and has dimensions)
    // We need to observe when the group is hovered to trigger calculation
    // For simplicity, we'll recalculate on tooltipText change, assuming it might rerender.
    // A more robust solution might involve observing visibility or using a ResizeObserver.
    calculatePosition();

    // Add a listener if the tooltip is meant to adjust on window resize dynamically
    window.addEventListener('resize', calculatePosition);
    return () => window.removeEventListener('resize', calculatePosition);

  }, [tooltipText, tooltipRef, iconRef]); // Rerun when text or refs change

  return (
    <div ref={iconRef} className="relative group flex items-center justify-center cursor-default">
      <Info className="h-4 w-4 text-gray-500 group-hover:text-gray-700 group-hover:scale-110 transition-all duration-150" />
      <div
        ref={tooltipRef}
        style={dynamicStyles} // Apply only dynamic positioning styles
        className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 
                   px-3 py-1.5 bg-black text-white text-xs rounded-md shadow-lg whitespace-nowrap 
                   opacity-0 invisible group-hover:opacity-100 group-hover:visible 
                   transition-opacity duration-300 z-10"
      >
        {tooltipText}
      </div>
    </div>
  );
};

export default InfoIconWithTooltip; 