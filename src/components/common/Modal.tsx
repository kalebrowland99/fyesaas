import React, { ReactNode, MouseEvent } from 'react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    children: ReactNode;
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
    footer?: ReactNode;
    autoHeight?: boolean; // When true, modal grows naturally without max-height
    titleSize?: 'sm' | 'md' | 'lg' | 'xl'; // Add title size option
}

/**
 * A reusable modal component that follows a consistent design pattern
 * Based on the EnhancedClientFormModal design
 */
const Modal: React.FC<ModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    maxWidth = 'md',
    footer,
    autoHeight = false,
    titleSize = 'md',
}) => {
    if (!isOpen) return null;

    const maxWidthClasses = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
    };

    const titleSizeClasses = {
        sm: 'text-sm',
        md: 'text-lg',
        lg: 'text-xl',
        xl: 'text-2xl',
    };

    const handleBackdropClick = (e: MouseEvent<HTMLDivElement>) => {
        if (e.target === e.currentTarget) {
            onClose();
        }
    };

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto"
            onClick={handleBackdropClick}
        >
            <div className={`bg-white rounded-lg shadow-xl w-full ${maxWidthClasses[maxWidth]} ${autoHeight ? 'my-8' : 'max-h-[90vh]'} flex flex-col`}>
                <div className="flex justify-center items-center p-6 border-b relative">
                    {title && <h2 className={`${titleSizeClasses[titleSize]} font-semibold text-center`}>{title}</h2>}
                    <button
                        onClick={onClose}
                        className="absolute right-6 text-gray-400 hover:text-gray-600 text-2xl leading-none"
                        aria-label="Close"
                    >
                        &times;
                    </button>
                </div>

                <div className={`${autoHeight ? 'p-6' : 'flex-grow overflow-y-auto p-6'}`}>
                    {children}
                </div>

                {footer && (
                    <div className="p-6 border-t bg-gray-50">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Modal; 