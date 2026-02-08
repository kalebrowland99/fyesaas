import React, { InputHTMLAttributes, useState } from 'react';

interface FormInputProps extends InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement> {
    label: string;
    name: string;
    error?: string;
    touched?: boolean;
    required?: boolean;
    type?: 'text' | 'email' | 'password' | 'tel' | 'date' | 'time' | 'datetime-local' | 'number' | 'textarea' | 'select';
    options?: { value: string; label: string }[];
    containerClassName?: string;
    requirements?: string[];
    showRequirements?: boolean;
    helperText?: string;
}

const FormInput: React.FC<FormInputProps> = ({
    label,
    name,
    error,
    touched = false,
    required = false,
    type = 'text',
    options = [],
    containerClassName = '',
    requirements = [],
    showRequirements = false,
    helperText,
    onFocus,
    onBlur,
    ...props
}) => {
    const [isFocused, setIsFocused] = useState(false);
    const baseClasses = "mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm";

    // Show error state if field has been touched and has an error
    const hasError = touched && error;
    const inputClasses = `${baseClasses} ${hasError ? 'border-red-500' : ''}`;

    // Handle focus/blur to show requirements
    const handleFocus = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setIsFocused(true);
        if (onFocus) onFocus(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setIsFocused(false);
        if (onBlur) onBlur(e);
    };

    // Determine when to show requirements
    const shouldShowRequirements = showRequirements || (isFocused && requirements.length > 0);

    return (
        <div className={`mb-4 ${containerClassName}`}>
            <div className="flex justify-between">
                <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
                {/* Show character count for textarea */}
                {type === 'textarea' && props.maxLength && props.value && (
                    <span className="text-xs text-gray-500">
                        {String(props.value).length}/{props.maxLength}
                    </span>
                )}
            </div>

            {helperText && !hasError && (
                <p className="mt-1 mb-1 text-sm text-gray-500">{helperText}</p>
            )}

            {type === 'textarea' ? (
                <textarea
                    id={name}
                    name={name}
                    className={inputClasses}
                    rows={3}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    {...props as React.TextareaHTMLAttributes<HTMLTextAreaElement>}
                />
            ) : type === 'select' ? (
                <select
                    id={name}
                    name={name}
                    className={inputClasses}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    {...props as React.SelectHTMLAttributes<HTMLSelectElement>}
                >
                    <option value="" disabled selected>
                        {props.placeholder || 'Select an option'}
                    </option>
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            ) : (
                <input
                    id={name}
                    name={name}
                    type={type}
                    className={inputClasses}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    {...props as React.InputHTMLAttributes<HTMLInputElement>}
                />
            )}

            {/* Show error message */}
            {hasError && (
                <p className="mt-1 text-sm text-red-600">{error}</p>
            )}

            {/* Show requirements */}
            {shouldShowRequirements && requirements.length > 0 && (
                <div className="mt-1">
                    <p className="text-xs text-gray-600 font-medium">Requirements:</p>
                    <ul className="list-disc list-inside text-xs text-gray-600 pl-1">
                        {requirements.map((req, index) => (
                            <li key={index}>{req}</li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    );
};

export default FormInput; 