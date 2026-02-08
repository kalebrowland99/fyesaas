import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  EyeIcon,
  SettingsIcon,
  PencilIcon,
  Trash2Icon
} from 'lucide-react';

// Define props for the FileActionsMenu component
interface FileActionsMenuProps {
  fileId: string;
  isStripeInvoice: boolean;
  onAction: (action: string, fileId: string) => void;

  // New props for portal
  portalDropdownRef: React.RefObject<HTMLDivElement | null>;
  dropdownPosition: { top: number; left: number; width: number }; // Assuming it's never null when menu is open
}

const FileActionsMenu: React.FC<FileActionsMenuProps> = ({
  fileId,
  isStripeInvoice,
  onAction,
  portalDropdownRef,
  dropdownPosition
}) => {
  // If dropdownPosition is null, we shouldn't be rendering, but as a safeguard:
  if (!dropdownPosition) return null;
  
  // State for adjusted position to handle screen edges
  const [adjustedPosition, setAdjustedPosition] = useState(dropdownPosition);
  
  // Effect to adjust position if menu would go off screen
  useEffect(() => {
    const adjustMenuPosition = () => {
      // Get menu width and actual menu element if available
      const menuWidth = 192; // w-48 = 12rem = 192px
      const menuElement = portalDropdownRef.current;
      
      // Get viewport dimensions
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const scrollY = window.scrollY;
      
      // Start with the provided position
      let { top, left } = dropdownPosition;
      
      // Get actual menu height if available
      const menuHeight = menuElement ? menuElement.offsetHeight : 140; // Fallback height
      
      // Safety margin from edges
      const safetyMargin = 16; // Increased from 10px to 16px
      
      // Adjust horizontal position if needed
      // First check if it would go off right edge
      if (left + menuWidth > viewportWidth - safetyMargin) {
        // Position from right edge with safety margin
        left = viewportWidth - menuWidth - safetyMargin;
      }
      
      // Then check if it would go off left edge
      if (left < safetyMargin) {
        // Position from left edge with safety margin
        left = safetyMargin;
      }
      
      // Adjust vertical position if needed
      // Check if menu would go below viewport
      if (top + menuHeight > viewportHeight + scrollY - safetyMargin) {
        // Try to position above trigger if it would go off bottom
        // Calculate position above the trigger (considering its height)
        const positionAbove = top - menuHeight - 40; // 40px for trigger height + spacing
        
        // Only position above if there's enough space, otherwise adjust to fit at bottom
        if (positionAbove > scrollY + safetyMargin) {
          top = positionAbove;
        } else {
          // If can't position above, keep at bottom with max visible height
          top = viewportHeight + scrollY - menuHeight - safetyMargin;
        }
      }
      
      // Update state with adjusted position
      setAdjustedPosition({ ...dropdownPosition, top, left });
    };
    
    adjustMenuPosition();
    
    // Listen for resize and scroll events
    window.addEventListener('resize', adjustMenuPosition);
    window.addEventListener('scroll', adjustMenuPosition, true);
    
    return () => {
      window.removeEventListener('resize', adjustMenuPosition);
      window.removeEventListener('scroll', adjustMenuPosition, true);
    };
  }, [dropdownPosition, portalDropdownRef]);

  return createPortal(
    <div 
      ref={portalDropdownRef}
      className="fixed mt-1 w-48 bg-white rounded-md shadow-lg z-50 border border-gray-200 py-1"
      style={{
        top: `${adjustedPosition.top}px`,
        left: `${adjustedPosition.left}px`,
      }}
      onClick={(e) => e.stopPropagation()}
    >
      <ul className="text-sm text-gray-700">
        <li>
          <button 
            onClick={() => onAction('Preview', fileId)}
            className="w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center"
          >
            <EyeIcon className="w-4 h-4 mr-2 text-gray-500" />
            Preview
          </button>
        </li>
        <li>
          <button 
            onClick={() => onAction('Rename', fileId)}
            className={`w-full text-left px-4 py-2 hover:bg-gray-100 flex items-center ${
              isStripeInvoice
                ? 'opacity-50 cursor-not-allowed text-gray-400' 
                : 'text-gray-700'
            }`}
            disabled={isStripeInvoice}
          >
            <PencilIcon className={`w-4 h-4 mr-2 ${isStripeInvoice ? 'text-gray-400' : 'text-gray-500'}`} />
            Rename
          </button>
        </li>
        <li className="border-t border-gray-100 my-1"></li>
        <li>
          <button 
            onClick={() => onAction('Delete', fileId)}
            className="w-full text-left px-4 py-2 text-red-600 hover:bg-red-50 flex items-center"
          >
            <Trash2Icon className="w-4 h-4 mr-2" />
            Delete
          </button>
        </li>
      </ul>
    </div>,
    document.body
  );
};

export default FileActionsMenu; 