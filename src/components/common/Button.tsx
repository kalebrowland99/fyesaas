import React from 'react';
import clsx from 'clsx';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  className?: string;
  variant?: 'primary' | 'secondary' | 'danger'; // Optional: for different button styles later
  size?: 'sm' | 'md' | 'lg'; // Optional: for different sizes
}

const Button: React.FC<ButtonProps> = ({
  children,
  className,
  onClick,
  disabled,
  type = 'button', // Default to button type
  variant = 'primary', // Default to primary (black) style
  size = 'md',      // Default to medium size
  ...props
}) => {

  const baseStyles = 'font-medium rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };

  const variantStyles = {
    primary: 'bg-black text-white hover:bg-gray-800 focus:ring-gray-500 disabled:bg-gray-300 disabled:cursor-not-allowed',
    // Secondary and danger can be defined later if needed
    secondary: 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50 focus:ring-indigo-500 disabled:bg-gray-100 disabled:text-gray-400',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500 disabled:bg-red-300',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        baseStyles,
        sizeStyles[size],
        variantStyles[variant],
        className // Allow overriding/adding classes
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button; 