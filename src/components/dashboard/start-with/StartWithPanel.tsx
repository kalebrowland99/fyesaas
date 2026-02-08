import React from 'react';
import { useNavigate } from 'react-router-dom';

interface StartWithPanelProps {
  onNewContactClick: () => void;
  onNewProjectClick: () => void;
  onNewInvoiceClick: () => void;
  onNewContractClick: () => void;
  onNewMeetingClick: () => void;
  // Navigation is handled internally, but could be passed as props if needed elsewhere
}

const StartWithPanel: React.FC<StartWithPanelProps> = ({
  onNewContactClick,
  onNewProjectClick,
  onNewInvoiceClick,
  onNewContractClick,
  onNewMeetingClick,
}) => {
  const navigate = useNavigate(); // Hook for navigation

  return (
    <div className="bg-white rounded-md shadow-sm p-3 sm:p-4 h-auto flex flex-col">
      <h2 className="text-base sm:text-lg font-medium mb-3 sm:mb-4">Start with</h2>
      <div className="flex-grow">
        <div className="flex flex-col gap-2">
          {/* Removed New contact button */}
          {/* <button
            className="border rounded-md p-2 flex items-center gap-2 sm:gap-3 hover:bg-gray-50 text-sm sm:text-base"
            onClick={onNewContactClick}
          >
            <span className="text-lg sm:text-xl">✨</span>
            <span>New contact</span>
          </button> */}
          <button
            className="border rounded-md p-2 flex items-center gap-2 sm:gap-3 hover:bg-gray-50 text-sm sm:text-base new-project-button"
            onClick={onNewProjectClick}
          >
            <span className="text-lg sm:text-xl">📁</span>
            <span>New project</span>
          </button>
          <button
            className="border rounded-md p-2 flex items-center gap-2 sm:gap-3 hover:bg-gray-50 text-sm sm:text-base new-invoice-button"
            onClick={onNewInvoiceClick}
          >
            <span className="text-lg sm:text-xl">🧾</span>
            <span>New invoice</span>
          </button>
          <button
            className="border rounded-md p-2 flex items-center gap-2 sm:gap-3 hover:bg-gray-50 text-sm sm:text-base new-contract-button"
            onClick={onNewContractClick}
          >
            <span className="text-lg sm:text-xl">🖋</span>
            <span>New contract</span>
          </button>
          <button
            className="border rounded-md p-2 flex items-center gap-2 sm:gap-3 hover:bg-gray-50 text-sm sm:text-base new-schedule-button"
            onClick={onNewMeetingClick}
          >
            <span className="text-lg sm:text-xl">📅</span>
            <span>New schedule</span>
          </button>
          <button
            className="border rounded-md p-2 flex items-center gap-2 sm:gap-3 hover:bg-gray-50 text-sm sm:text-base new-form-button"
            onClick={() => navigate('/forms-list')}
          >
            <span className="text-lg sm:text-xl">📝</span>
            <span>New form</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default StartWithPanel; 