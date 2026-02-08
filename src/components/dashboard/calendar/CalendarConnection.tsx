import React, { useState } from 'react';
import Spinner from '../../common/Spinner';
import GoogleAuthWarningModal from '../../common/GoogleAuthWarningModal';

interface CalendarConnectionProps {
  onConnect: () => void;
  loading: boolean;
  error: string | null;
}

export const CalendarConnection: React.FC<CalendarConnectionProps> = ({
  onConnect,
  loading,
  error
}) => {
  const [showWarningModal, setShowWarningModal] = useState(false);

  const handleConnectClick = () => {
    setShowWarningModal(true);
  };

  return (
    <>
      <div className="bg-white rounded-md shadow-sm p-4 flex flex-col min-h-[300px] col-span-1">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-medium flex items-center gap-1">
            Calendar
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="8"
                cy="8"
                r="7"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <path
                d="M8 5V9M8 11V11.01"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </h2>
        </div>

        <div className="flex-grow flex flex-col items-center justify-center py-6">
          {error ? (
            <div className="text-center">
              <div className="text-red-500 mb-4">{error}</div>
              <button
                onClick={handleConnectClick}
                className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition-colors"
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <div className="text-center">
              <svg className="h-16 w-16 text-blue-500 mx-auto mb-6" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11zM7 11h5v5H7v-5z"/>
              </svg>
              <h3 className="text-lg font-medium mb-2">Connect your calendar</h3>
              <p className="text-gray-500 text-sm mb-4">
                Never miss a meeting by syncing your calendar.
              </p>
              <button
                onClick={handleConnectClick}
                disabled={loading}
                className="mt-4 inline-flex items-center justify-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-75 min-w-[150px]"
              >
                {loading ? (
                  <>
                    <Spinner size="h-5 w-5" />
                    <span className="ml-2">Connecting...</span>
                  </>
                ) : (
                  "Connect Calendar"
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Google Auth Warning Modal */}
      <GoogleAuthWarningModal
        isOpen={showWarningModal}
        onClose={() => setShowWarningModal(false)}
        onContinue={() => {
          setShowWarningModal(false);
          onConnect();
        }}
        serviceName="Calendar"
        isLoading={loading}
      />
    </>
  );
}; 