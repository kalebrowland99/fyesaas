import React, { useState } from 'react';
import Modal from '../common/Modal';
import {
  initiateGoogleLink,
  GMAIL_SEND_SCOPES,
  PROFILE_SCOPES
} from '../../lib/googleApi';

interface ConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectSuccess?: () => void;
}

const ConnectionModal: React.FC<ConnectionModalProps> = ({ isOpen, onClose, onConnectSuccess }) => {
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async () => {
    setConnecting(true);
    setError(null);
    
    try {
      // Initiate Google link with the gmail.send scope
      await initiateGoogleLink([...PROFILE_SCOPES, ...GMAIL_SEND_SCOPES]);
      // This will redirect to Google OAuth, page will reload after auth
      // onConnectSuccess would only be called if the flow doesn't redirect
      if (onConnectSuccess) {
        onConnectSuccess();
      }
    } catch (e: any) {
      console.error('Error initiating Google connection:', e);
      setError(e.message || 'Failed to start Google connection');
      setConnecting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Gmail Connection Required"
      maxWidth="md"
    >
      <div className="flex flex-col items-center py-4">
        <div className="mb-6 text-center">
          <svg className="h-16 w-16 mx-auto mb-4" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V6C22 4.9 21.1 4 20 4Z" fill="#D14836"/>
            <path d="M12 12.7L20 8V6L12 10.7L4 6V8L12 12.7Z" fill="#FFFFFF"/>
            <path d="M4 6H20V8L12 12.7L4 8V6Z" fill="#EFEFEF" fillOpacity="0.6"/>
          </svg>
          
          <h3 className="text-lg font-semibold text-gray-800 mb-2">
            Send Email Permission Needed
          </h3>
          
          <p className="text-gray-600 mb-4">
            To send feedback directly from the app, we need permission to send emails through your Gmail account.
          </p>
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md text-sm">
              {error}
            </div>
          )}
        </div>
        
        <div className="flex justify-center space-x-4">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-600 hover:text-gray-800"
            disabled={connecting}
          >
            Cancel
          </button>
          
          <button
            onClick={handleConnect}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-300 flex items-center"
            disabled={connecting}
          >
            {connecting ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Connecting...
              </>
            ) : (
              'Connect Gmail'
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default ConnectionModal; 