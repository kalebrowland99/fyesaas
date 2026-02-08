import React from 'react';
import { X, Briefcase, User } from 'lucide-react'; // Using Briefcase for Project, User for Client

interface NoteTypeSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectType: (type: 'project' | 'client') => void;
}

const NoteTypeSelectionModal: React.FC<NoteTypeSelectionModalProps> = ({ isOpen, onClose, onSelectType }) => {
  if (!isOpen) return null;

  const handleSelect = (type: 'project' | 'client') => {
    onSelectType(type);
    // onClose(); // NewNotePopup will handle closing or hiding this.
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-semibold text-gray-800">Create Note For...</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <p className="text-gray-600 mb-4">
            Please choose whether this note is related to a specific project or a client.
          </p>
          
          <button
            onClick={() => handleSelect('project')}
            className="w-full flex items-center justify-center gap-3 p-4 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-800 transition border border-gray-200"
          >
            <Briefcase className="w-5 h-5 text-gray-600" />
            <span className="text-md font-medium">Project</span>
          </button>
          
          <button
            onClick={() => handleSelect('client')}
            className="w-full flex items-center justify-center gap-3 p-4 bg-gray-100 hover:bg-gray-200 rounded-lg text-gray-800 transition border border-gray-200"
          >
            <User className="w-5 h-5 text-gray-600" />
            <span className="text-md font-medium">Client</span>
          </button>
        </div>
        
        <div className="mt-6 text-center">
            <button
                onClick={onClose}
                className="text-sm text-gray-500 hover:text-gray-700"
            >
                Cancel
            </button>
        </div>
      </div>
    </div>
  );
};

export default NoteTypeSelectionModal; 