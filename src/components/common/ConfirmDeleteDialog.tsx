import React from 'react';
import Button from './Button'; // Assuming Button.tsx is in the same common folder
import Spinner from './Spinner'; // Import Spinner

interface ConfirmDeleteDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    itemName?: string;
    title?: string;
    message?: React.ReactNode; // Allow for custom message override
    confirmButtonText?: string;
    cancelButtonText?: string;
    isDeleting?: boolean; // Add isDeleting prop
}

const ConfirmDeleteDialog: React.FC<ConfirmDeleteDialogProps> = ({
    isOpen,
    onClose,
    onConfirm,
    itemName,
    title = "Confirm Delete",
    message,
    confirmButtonText = "Delete",
    cancelButtonText = "Cancel",
    isDeleting, // Destructure isDeleting
}) => {
    if (!isOpen) {
        return null;
    }

    const dialogMessage = message || (
        <p className="mb-4 text-sm text-gray-600">
            Are you sure you want to delete{' '}
            {itemName ? <span className="font-semibold">{itemName}</span> : 'this item'}?
            This action cannot be undone.
        </p>
    );

    return (
        <div
            className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4"
            onClick={onClose} // Close when clicking overlay
        >
            <div
                className="bg-white p-6 rounded-lg shadow-xl max-w-sm w-full mx-auto"
                onClick={(e) => e.stopPropagation()} // Prevent click from bubbling to overlay
            >
                <h3 className="text-lg font-semibold text-gray-800 mb-3">{title}</h3>
                {dialogMessage}
                <div className="flex justify-end space-x-3 mt-6">
                    <Button
                        variant="secondary"
                        onClick={onClose}
                        size="md"
                    >
                        {cancelButtonText}
                    </Button>
                    <Button
                        variant="danger"
                        onClick={onConfirm}
                        size="md"
                        disabled={isDeleting} // Disable button when deleting
                    >
                        {isDeleting ? (
                            <Spinner size="h-5 w-5" />
                        ) : (
                            confirmButtonText
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmDeleteDialog; 