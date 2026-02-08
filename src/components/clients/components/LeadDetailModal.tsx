import React from 'react';

interface LeadDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  submissionData: any; // Consider defining a more specific type for submission_data
}

const LeadDetailModal: React.FC<LeadDetailModalProps> = ({ isOpen, onClose, submissionData }) => {
  if (!isOpen || !submissionData) {
    return null;
  }

  const renderSubmissionData = () => {
    return Object.entries(submissionData).map(([key, value]) => {
      // Skip any internal or unwanted keys if necessary
      if (key === 'submittedAt' || key === '_cursor_original_index') return null; 

      let displayValue: React.ReactNode;
      if (typeof value === 'boolean') {
        displayValue = value ? 'Yes' : 'No';
      } else if (value instanceof Date) {
        displayValue = value.toLocaleString();
      } else if (typeof value === 'object' && value !== null) {
        try {
          displayValue = <pre className="whitespace-pre-wrap break-all">{JSON.stringify(value, null, 2)}</pre>;
        } catch (e) {
          displayValue = '[Unserializable Object]';
        }
      } else {
        displayValue = String(value);
      }

      return (
        <div key={key} className="py-2 grid grid-cols-3 gap-4 border-b border-gray-100 last:border-b-0">
          <dt className="text-sm font-medium text-gray-500 capitalize col-span-1">{key.replace(/_/g, ' ')}</dt>
          <dd className="text-sm text-gray-900 col-span-2">{displayValue || 'N/A'}</dd>
        </div>
      );
    });
  };

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full flex items-center justify-center z-50">
      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-lg mx-auto max-h-[80vh]">
        <div className="flex justify-between items-center p-5 border-b border-gray-200 sticky top-0 bg-white z-10">
          <h3 className="text-lg font-medium leading-6 text-gray-900">
            Lead Details
          </h3>
          <button
            onClick={onClose}
            className="text-gray-400 bg-transparent hover:bg-gray-200 hover:text-gray-900 rounded-lg text-sm p-1.5 ml-auto inline-flex items-center"
            aria-label="Close modal"
          >
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd"></path></svg>
          </button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto max-h-[calc(80vh-120px)]"> {/* Adjust max-height considering header/footer */}
          <dl>
            {renderSubmissionData()}
          </dl>
        </div>
        <div className="flex items-center justify-end p-5 border-t border-gray-200 sticky bottom-0 bg-white z-10">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default LeadDetailModal; 