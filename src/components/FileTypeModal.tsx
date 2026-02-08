import React from 'react';
import Modal from './common/Modal'; // Import the common Modal component
import {
  FileIcon,
  FileTextIcon,
  FileCheckIcon,
  ReceiptIcon,
  ClipboardListIcon,
  PlusIcon
} from 'lucide-react';

type FileType = 'invoice' | 'contract' | 'service' | 'questionnaire';

interface FileTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (type: FileType) => void;
}

const FileTypeModal: React.FC<FileTypeModalProps> = ({ isOpen, onClose, onSelect }) => {
  // The if (!isOpen) return null; is handled by the Modal component itself

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Choose File Type"
      maxWidth="md" // max-w-md from original styling
    >
      <p className="text-gray-600 mb-6">Select the type of file you want to create</p>
      <div className="grid gap-4">
        <button
          onClick={() => onSelect('invoice')}
          className="flex items-center p-4 border border-gray-300 rounded-md hover:bg-blue-50 hover:border-blue-300 transition-colors"
        >
          <div className="rounded-full bg-blue-100 p-2 mr-3">
            <ReceiptIcon className="h-6 w-6 text-blue-600" />
          </div>
          <div className="text-left">
            <div className="font-medium">Invoice</div>
            <div className="text-sm text-gray-500">Create a new invoice for a client</div>
          </div>
        </button>

        <button
          onClick={() => onSelect('contract')}
          className="flex items-center p-4 border border-gray-300 rounded-md hover:bg-green-50 hover:border-green-300 transition-colors"
        >
          <div className="rounded-full bg-green-100 p-2 mr-3">
            <FileTextIcon className="h-6 w-6 text-green-600" />
          </div>
          <div className="text-left">
            <div className="font-medium">Contract</div>
            <div className="text-sm text-gray-500">Create a new contract for a client</div>
          </div>
        </button>

        <button
          onClick={() => onSelect('service')}
          className="flex items-center p-4 border border-gray-300 rounded-md hover:bg-amber-50 hover:border-amber-300 transition-colors"
        >
          <div className="rounded-full bg-amber-100 p-2 mr-3">
            <FileCheckIcon className="h-6 w-6 text-amber-600" />
          </div>
          <div className="text-left">
            <div className="font-medium">Service</div>
            <div className="text-sm text-gray-500">Create a new service offering</div>
          </div>
        </button>

        <button
          onClick={() => onSelect('questionnaire')}
          className="flex items-center p-4 border border-gray-300 rounded-md hover:bg-purple-50 hover:border-purple-300 transition-colors"
        >
          <div className="rounded-full bg-purple-100 p-2 mr-3">
            <ClipboardListIcon className="h-6 w-6 text-purple-600" />
          </div>
          <div className="text-left">
            <div className="font-medium">Questionnaire</div>
            <div className="text-sm text-gray-500">Create a new client questionnaire</div>
          </div>
        </button>
      </div>
    </Modal>
  );
};

export default FileTypeModal; 