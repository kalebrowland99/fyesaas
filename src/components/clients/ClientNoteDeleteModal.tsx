import React from 'react';

interface ClientNoteDeleteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  noteTitle?: string; // Optional: if you want to display the note title
}

const ClientNoteDeleteModal: React.FC<ClientNoteDeleteModalProps> = ({ 
  isOpen, 
  onClose, 
  onConfirm,
  noteTitle
}) => {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <h3 className="text-lg font-semibold mb-4">Confirm Deletion</h3>
        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to delete this note{noteTitle ? `: "${noteTitle}"` : ''}? 
          This action cannot be undone.
        </p>
        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md border border-gray-300"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md"
          >
            Delete Note
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClientNoteDeleteModal; 