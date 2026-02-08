import { useState, useCallback } from 'react';

export type ValidationRule = {
    test: (value: any) => boolean;
    message: string;
};

export type ValidationRules = {
    [key: string]: ValidationRule[];
};

/**
 * A custom hook for form validation
 */
export const useFormValidation = <T extends Record<string, any>>(initialData: T) => {
    const [formData, setFormData] = useState<T>(initialData);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [touched, setTouched] = useState<Record<string, boolean>>({});

    // Common validation rules
    const rules = {
        required: (message = 'This field is required'): ValidationRule => ({
            test: (value) => {
                if (typeof value === 'string') return value.trim().length > 0;
                if (value === null || value === undefined) return false;
                return true;
            },
            message,
        }),
        email: (message = 'Please enter a valid email address'): ValidationRule => ({
            test: (value) => {
                return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ''));
            },
            message,
        }),
        minLength: (length: number, message = `Must be at least ${length} characters`): ValidationRule => ({
            test: (value) => String(value || '').length >= length,
            message,
        }),
        maxLength: (length: number, message = `Must be less than ${length} characters`): ValidationRule => ({
            test: (value) => String(value || '').length <= length,
            message,
        }),
        pattern: (pattern: RegExp, message = 'Invalid format'): ValidationRule => ({
            test: (value) => pattern.test(String(value || '')),
            message,
        }),
        phone: (message = 'Please enter a valid phone number'): ValidationRule => ({
            test: (value) => {
                const stringValue = String(value || '');
                if (!stringValue) return true; // Allow empty values for optional fields
                // Simple phone validation - can be improved for different formats
                return /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/.test(stringValue);
            },
            message,
        }),
        url: (message = 'Please enter a valid URL (e.g., website.com or https://example.com)'): ValidationRule => ({
            test: (value) => {
                if (!value) return true; // Allow empty values
                const stringValue = String(value);
                if (/^https?:\/\//i.test(stringValue)) {
                    try {
                        const url = new URL(stringValue);
                        return !!url.protocol && url.hostname.includes('.');
                    } catch {
                        return false;
                    }
                } else {
                    // Revised regex for protocol-less domains like domain.com or sub.domain.com
                    // Allows alphanumeric, hyphens, requires at least one dot and TLD of 2+ chars.
                    return /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+$/.test(stringValue) ||
                        /^localhost(:[0-9]+)?$/.test(stringValue);
                }
            },
            message,
        }),
        match: (field: keyof T, message = 'Fields do not match'): ValidationRule => ({
            test: (value) => value === formData[field],
            message,
        }),
        custom: (testFn: (value: any) => boolean, message: string): ValidationRule => ({
            test: testFn,
            message,
        }),
    };

    // Handle input changes
    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        setTouched(prev => ({ ...prev, [name]: true }));
    }, []);

    // Set field value programmatically 
    const setFieldValue = useCallback((name: string, value: any) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    }, []);

    // Mark a field as touched
    const markAsTouched = useCallback((name: string) => {
        setTouched(prev => ({ ...prev, [name]: true }));
    }, []);

    // Validate a single field
    const validateField = useCallback((name: string, value: any, validationRules: ValidationRules) => {
        if (!validationRules[name] || !validationRules[name].length) return '';

        for (const rule of validationRules[name]) {
            if (!rule.test(value)) {
                return rule.message;
            }
        }
        return '';
    }, []);

    // Validate the entire form
    const validateForm = useCallback((validationRules: ValidationRules) => {
        const newErrors: Record<string, string> = {};
        let isValid = true;

        // Mark all fields as touched when validating the whole form
        const newTouched: Record<string, boolean> = {};
        Object.keys(validationRules).forEach(field => {
            newTouched[field] = true;
        });
        setTouched(prev => ({ ...prev, ...newTouched }));

        // Validate each field
        Object.keys(validationRules).forEach(field => {
            const error = validateField(field, formData[field], validationRules);
            if (error) {
                newErrors[field] = error;
                isValid = false;
            }
        });

        setErrors(newErrors);
        return isValid;
    }, [formData, validateField]);

    // Reset form to initial values
    const resetForm = useCallback((newInitialData?: T) => {
        setFormData(newInitialData || initialData);
        setErrors({});
        setTouched({});
    }, [initialData]);

    return {
        formData,
        errors,
        touched,
        rules,
        handleChange,
        setFieldValue,
        markAsTouched,
        validateField,
        validateForm,
        resetForm
    };
};

export default useFormValidation; 