import React from 'react';
import Button from './Button'; // Import the new Button component

interface EmptyStateProps {
  icon: React.ReactNode; // Expect an SVG or icon component
  description: string;
  buttonText?: React.ReactNode; // Changed from string to React.ReactNode
  onButtonClick?: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ 
  icon, 
  description, 
  buttonText, 
  onButtonClick 
}) => {
  return (
    <div className="flex flex-col items-center justify-center text-center h-full py-8 px-4">
      <div className="text-gray-400 mb-4">
        {icon}
      </div>
      <p className="text-gray-500 mb-6 max-w-xs mx-auto">{description}</p>
      {buttonText && onButtonClick && (
        <Button onClick={onButtonClick}>
          {buttonText}
        </Button>
      )}
    </div>
  );
};

export default EmptyState; 