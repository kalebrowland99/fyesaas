import React, { useState, useEffect } from 'react';
import * as FileTypes from '../types'; // Assuming types are in ../types
import Modal from '../../common/Modal'; // Import the common Modal component
import Spinner from '../../common/Spinner';
import FormButton from '../../common/FormButton'; // For consistent button styling

interface RenameFileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (newName: string) => Promise<void>; // Make onSave async
  file: FileTypes.FileItem | null;
}

const RenameFileModal: React.FC<RenameFileModalProps> = ({ isOpen, onClose, onSave, file }) => {
  const [newName, setNewName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (file) {
      setNewName(file.file_name || '');
      setError(null); // Reset error when file changes
    }
  }, [file]);

  const handleSaveWrapper = async () => {
    if (!newName.trim() || !file) return;

    // Basic validation: Prevent renaming to the same name?
    // if (newName.trim() === file.file_name) {
    //   setError("New name must be different from the current name.");
    //   return;
    // }

    setIsSaving(true);
    setError(null);
    try {
      await onSave(newName.trim());
      onClose(); // Close modal on successful save
    } catch (err) {
      console.error("Error saving new name:", err);
      setError(err instanceof Error ? err.message : 'Failed to rename file.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleActualClose = () => {
    if (isSaving) return; // Prevent closing while saving
    onClose();
  };

  // if (!isOpen || !file) return null; // This check is handled by the Modal component

  const footerContent = (
    <div className="flex justify-end">
      <FormButton
        onClick={handleSaveWrapper}
        variant="primary"
        isLoading={isSaving}
        disabled={isSaving || !newName.trim()}
      >
        Save Name
      </FormButton>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen && !!file} // Ensure modal only shows if file is also present
      onClose={handleActualClose}
      title="Rename File"
      footer={footerContent}
      maxWidth="md"
    >
      {file && (
        <>
          <p className="text-sm text-gray-600 mb-1">Current name:</p>
          <p className="text-sm font-medium mb-4 break-all">{file.file_name}</p>

          <label htmlFor="newName" className="block text-sm font-medium text-gray-700 mb-1">New name:</label>
          <input
            type="text"
            id="newName"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            disabled={isSaving}
          />

          {error && (
            <p className="text-red-500 text-sm mt-2">{error}</p>
          )}
        </>
      )}
    </Modal>
  );
};

export default RenameFileModal; 