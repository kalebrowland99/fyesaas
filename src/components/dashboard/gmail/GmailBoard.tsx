import React from 'react';
import { EmailConnection } from './EmailConnection';
import { EmailList } from './EmailList';
import { Email } from '../../../lib/email';
import EmptyState from '../../common/EmptyState';
import { GmailEmptyIcon } from '../icons';
import InfoIconWithTooltip from '../../common/InfoIconWithTooltip';
import { RotateCw } from 'lucide-react';
import Spinner from '../../common/Spinner';

interface GmailBoardProps {
  unreadEmails: Email[];
  emailsConnected: boolean;
  emailsLoading: boolean;
  emailsDisplayCount: number;
  setEmailsDisplayCount: React.Dispatch<React.SetStateAction<number>>;
  setShowEmailPopup: React.Dispatch<React.SetStateAction<boolean>>;
  markingAsRead: boolean;
  onConnectGoogle: () => void;
  onDisconnectGoogle: () => Promise<void>;
  pollingInterval?: number;
  isConnectingGoogle?: boolean;
  setToastText: React.Dispatch<React.SetStateAction<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>>;
  setShowToast: React.Dispatch<React.SetStateAction<boolean>>;
  onRefreshEmails: () => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  showEmailPopup: boolean;
}

const GmailBoard: React.FC<GmailBoardProps> = ({
  unreadEmails,
  emailsConnected,
  emailsLoading,
  emailsDisplayCount,
  setEmailsDisplayCount,
  setShowEmailPopup,
  markingAsRead,
  onConnectGoogle,
  onDisconnectGoogle,
  pollingInterval = 1000,
  isConnectingGoogle,
  setToastText,
  setShowToast,
  onRefreshEmails,
  onMarkAllRead,
  showEmailPopup
}) => {
  return (
    <div
      id="messages-section"
      className="bg-white rounded-md shadow-sm p-5 col-span-2 flex flex-col h-[400px]"
    >
      <div className="flex justify-between items-center mb-4 flex-shrink-0">
        <h2 className="text-lg font-medium flex items-center gap-1">
          Unread Messages
          <InfoIconWithTooltip tooltipText="Displays unread messages from your connected Gmail account." />
          {emailsConnected && !isConnectingGoogle && unreadEmails.length > 0 && (
            <span className="ml-2 bg-gray-200 text-gray-800 text-xs font-medium px-2 py-0.5 rounded-full">
              {unreadEmails.length}
            </span>
          )}
        </h2>

        {(emailsConnected || isConnectingGoogle) && (
          <div className="flex items-center space-x-3">
            {emailsConnected && !isConnectingGoogle && !emailsLoading && !markingAsRead && (
              <button
                onClick={onRefreshEmails}
                title="Refresh emails"
                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
              >
                <RotateCw className="h-4 w-4" />
              </button>
            )}
            {emailsConnected && !isConnectingGoogle && unreadEmails.length > 0 && !markingAsRead && (
              <button
                onClick={onMarkAllRead}
                className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded-md text-xs hover:bg-gray-50 transition-colors"
              >
                Mark all as read
              </button>
            )}
            {(emailsConnected || isConnectingGoogle) && (
              <button
                onClick={onDisconnectGoogle}
                className="px-2 sm:px-3 py-1 sm:py-1.5 bg-red-500 text-white rounded-md text-[10px] sm:text-xs hover:bg-red-600 transition-colors"
              >
                Disconnect Gmail
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content Section - This div will grow and manage overflow for its children */}
      <div className="flex-grow min-h-0 overflow-y-auto">
        {isConnectingGoogle ? (
          // Full-board spinner for initial connection phase - centered
          <div className="h-full flex flex-col justify-center items-center">
            <Spinner size="h-10 w-10" />
            <p className="mt-2 text-gray-600">Connecting to Gmail...</p>
          </div>
        ) : !emailsConnected ? (
          // Not connecting, and not connected: Show EmptyState to connect - centered
          <div className="h-full flex flex-col justify-center items-center">
            <EmptyState
              icon={<GmailEmptyIcon />}
              description="Connect your Gmail account to see unread messages here."
              buttonText={'Connect Gmail'}
              onButtonClick={onConnectGoogle}
            />
          </div>
        ) : emailsLoading ? (
          // Connected, but loading new emails (e.g., after refresh) - centered
          <div className="h-full flex flex-col justify-center items-center">
            <Spinner size="h-8 w-8" />
          </div>
        ) : unreadEmails.length > 0 ? (
          // Connected and emails loaded - EmailList handles its own layout
          <EmailList
            unreadEmails={unreadEmails}
            emailsLoading={emailsLoading}
            emailsDisplayCount={emailsDisplayCount}
            setEmailsDisplayCount={setEmailsDisplayCount}
          />
        ) : (
          // Connected, no unread emails - EmptyState centered
          <div className="h-full flex flex-col justify-center items-center">
            <EmptyState
              icon={<GmailEmptyIcon />}
              description="Inbox zero! No unread messages found."
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default GmailBoard; 