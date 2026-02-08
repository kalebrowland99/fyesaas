import React, { useState } from 'react';
import GoogleAuthWarningModal from '../../common/GoogleAuthWarningModal';

interface EmailConnectionProps {
  setShowEmailPopup: React.Dispatch<React.SetStateAction<boolean>>;
  onConnectGoogle: () => void;
  isConnectingGoogle?: boolean;
}

export const EmailConnection: React.FC<EmailConnectionProps> = ({ setShowEmailPopup, onConnectGoogle, isConnectingGoogle }) => {
  const [showWarningModal, setShowWarningModal] = useState(false);

  const handleConnectClick = () => {
    setShowWarningModal(true);
  };

  return (
    <>
      <div className="flex flex-col items-center justify-center bg-gray-50 rounded-md p-8 text-center h-full min-h-[300px]">
        <div className="max-w-sm">
          <svg className="h-16 w-16 mx-auto mb-6" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4Z" fill="#D14836"/>
            <path d="M12 12.7L20 8V6L12 10.7L4 6V8L12 12.7Z" fill="#FFFFFF"/>
            <path d="M4 6H20V8L12 12.7L4 8V6Z" fill="#EFEFEF" fillOpacity="0.6"/>
          </svg>
          <h3 className="text-xl font-semibold text-gray-800 mb-2">Connect your Gmail</h3>
          <p className="text-gray-500 mb-4 text-sm">
            Connect your Gmail account to see your unread messages.
          </p>
          <button
            onClick={handleConnectClick}
            disabled={isConnectingGoogle}
            className="mt-4 inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-75"
          >
            {isConnectingGoogle ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Connecting...
              </>
            ) : (
              "Connect now"
            )}
          </button>
        </div>
      </div>

      {/* Google Auth Warning Modal */}
      <GoogleAuthWarningModal
        isOpen={showWarningModal}
        onClose={() => setShowWarningModal(false)}
        onContinue={() => {
          setShowWarningModal(false);
          onConnectGoogle(); // Call the original connect function passed as prop
        }}
        serviceName="Gmail"
        isLoading={isConnectingGoogle || false}
      />
    </>
  );
}; 