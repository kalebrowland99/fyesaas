import React from 'react';
import clsx from 'clsx';

interface TextButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
}

const TextButton: React.FC<TextButtonProps> = ({ 
  children, 
  className, 
  onClick, 
  disabled, 
  ...props 
}) => {
  return (
    <button
      type="button" // Default to button type
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        'text-sm font-medium', // Base text size and weight
        'text-black',          // Changed default text color to black
        'hover:text-gray-700',  // Changed hover effect for black text
        'disabled:text-gray-400', // Disabled state
        'disabled:cursor-not-allowed',
        'focus:outline-none', // Basic focus style (can be enhanced)
        // 'focus:ring-2 focus:ring-blue-500 focus:ring-offset-2', // Optional: more pronounced focus ring
        className // Allow overriding/adding classes
      )}
      {...props} // Pass through other button attributes
    >
      {children}
    </button>
  );
};

export default TextButton; 