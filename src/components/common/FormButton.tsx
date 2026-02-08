import React, { ButtonHTMLAttributes } from 'react';
import Spinner from './Spinner';

interface FormButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'danger' | 'success';
    isLoading?: boolean;
    icon?: React.ReactNode;
    fullWidth?: boolean;
}

const FormButton: React.FC<FormButtonProps> = ({
    children,
    variant = 'primary',
    isLoading = false,
    icon,
    fullWidth = false,
    className = '',
    ...props
}) => {
    const baseClasses = "px-4 py-2 rounded-md font-medium transition-colors focus:outline-none";

    const variantClasses = {
        primary: "bg-black text-white hover:bg-gray-800",
        secondary: "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300",
        danger: "bg-red-600 text-white hover:bg-red-700",
        success: "bg-green-600 text-white hover:bg-green-700"
    };

    const widthClasses = fullWidth ? "w-full" : "";

    // Apply the custom className at the end to ensure it can override the variant styles
    const buttonClasses = `${baseClasses} ${variantClasses[variant]} ${widthClasses} ${className}`;

    // Determine spinner color based on button variant
    const spinnerColor = variant === 'primary' ? 'border-white' : 'border-black';

    return (
        <button
            className={buttonClasses}
            disabled={isLoading}
            {...props}
        >
            <div className="flex items-center justify-center">
                {isLoading && (
                    <span className="mr-2">
                        <Spinner color={spinnerColor} />
                    </span>
                )}
                {icon && !isLoading && (
                    <span className="mr-2">
                        {icon}
                    </span>
                )}
                {children}
            </div>
        </button>
    );
};

export default FormButton; 