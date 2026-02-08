import React from 'react';
import { Email } from '../../../lib/email';
import Spinner from '../../common/Spinner';

interface EmailListProps {
  unreadEmails: Email[];
  emailsLoading: boolean;
  emailsDisplayCount: number;
  setEmailsDisplayCount: React.Dispatch<React.SetStateAction<number>>;
}

export const EmailList: React.FC<EmailListProps> = ({
  unreadEmails,
  emailsLoading,
  emailsDisplayCount,
  setEmailsDisplayCount
}) => {
  // Format the email date to a more readable format
  const formatEmailDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      const now = new Date();
      const diffTime = Math.abs(now.getTime() - date.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 0) {
        // Today - show time
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } else if (diffDays === 1) {
        // Yesterday
        return 'Yesterday';
      } else if (diffDays <= 7) {
        // Within a week
        return date.toLocaleDateString([], { weekday: 'short' });
      } else {
        // Older
        return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
      }
    } catch (e) {
      console.error("Error formatting date:", e);
      return dateString;
    }
  };

  // Extract sender name from email address
  const extractSenderName = (from: string) => {
    // Check if there's a name part (e.g., "John Doe <john@example.com>")
    const nameMatch = from.match(/^([^<]+)</);
    if (nameMatch && nameMatch[1]) {
      return nameMatch[1].trim();
    }

    // Just use the email address without the brackets
    const emailMatch = from.match(/<(.+)>/);
    if (emailMatch && emailMatch[1]) {
      return emailMatch[1];
    }

    // Last resort: return the whole string
    return from;
  };

  return (
    <div className="relative h-full flex flex-col">
      {emailsLoading ? (
        <div className="flex-grow flex justify-center items-center">
          <Spinner size="h-8 w-8" />
        </div>
      ) : unreadEmails.length > 0 ? (
        <>
          <div className="flex-grow mt-1 space-y-3 overflow-y-auto min-h-0">
            {unreadEmails.slice(0, emailsDisplayCount).map((email) => (
              <div
                key={email.id}
                className="flex items-start gap-x-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer group"
              >
                <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-700 font-medium flex-shrink-0">
                  {extractSenderName(email.from).charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {extractSenderName(email.from)}
                    </p>
                    <p className="text-xs text-gray-500 ml-2 whitespace-nowrap">
                      {formatEmailDate(email.date)}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-gray-800 truncate">
                    {email.subject || "(No subject)"}
                  </p>
                  <p className="text-sm text-gray-500 truncate">
                    {email.snippet || "..."}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {unreadEmails.length > emailsDisplayCount && (
            <button
              onClick={() => setEmailsDisplayCount(prev => prev + 5)}
              className="mt-4 text-gray-800 hover:text-black text-sm font-medium block mx-auto flex-shrink-0 transition-colors"
            >
              Show more messages
            </button>
          )}
        </>
      ) : (
        <div className="text-center py-8 flex-grow flex flex-col items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 19v-8.93a2 2 0 01.89-1.664l7-4.666a2 2 0 012.22 0l7 4.666A2 2 0 0121 10.07V19M3 19a2 2 0 002 2h14a2 2 0 002-2M3 19l6.75-4.5M21 19l-6.75-4.5M3 10l6.75 4.5M21 10l-6.75 4.5m0 0l-1.14.76a2 2 0 01-2.22 0l-1.14-.76" />
          </svg>
          <p className="text-gray-500">All caught up! No unread messages.</p>
        </div>
      )}
    </div>
  );
}; 