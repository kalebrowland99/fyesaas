import React from 'react';
import Button from './Button'; // Assuming Button.tsx is in the same common folder

interface SuccessDialogProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    message?: React.ReactNode;
    buttonText?: string;
}

const SuccessDialog: React.FC<SuccessDialogProps> = ({
    isOpen,
    onClose,
    title = "Success!",
    message,
    buttonText = "OK",
}) => {
    if (!isOpen) {
        return null;
    }

    const dialogMessage = message || (
        <p className="mb-4 text-sm text-gray-600">
            Operation completed successfully.
        </p>
    );

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4"
        // onClick={onClose} // Optional: close when clicking overlay
        >
            <div
                className="bg-white p-6 rounded-lg shadow-xl max-w-sm w-full mx-auto"
                onClick={(e) => e.stopPropagation()} // Prevent click from bubbling to overlay
            >
                <div className="flex items-center mb-3">
                    <svg className="h-6 w-6 text-green-500 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
                </div>
                {dialogMessage}
                <div className="flex justify-end space-x-3 mt-6">
                    <Button
                        variant="primary" // Assuming a 'primary' variant exists for your Button component
                        onClick={onClose}
                        size="md"
                    >
                        {buttonText}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default SuccessDialog; 