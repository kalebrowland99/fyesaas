import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  // fetchUnreadEmails, // Removed from here
  // markEmailsAsRead, // Assuming this also needs refactoring later
  // validateToken, // No longer needed here
  // tryRefreshGoogleToken, // No longer needed here
  type Email
} from '../../../lib/email'; // Ensure fetchUnreadEmails uses getFreshGoogleAccessToken internally
import {
  fetchUnreadEmails, // Import from googleApi now
  connectGoogleAccount, // Use this to reconnect
  initiateGoogleLink, // <<< ADDED IMPORT
  GMAIL_READONLY_SCOPES, // Corrected import
  GMAIL_MODIFY_SCOPES,  // Corrected import
  PROFILE_SCOPES, // <<< ENSURE THIS IS IMPORTED
  showGoogleReconnectToast, // Still useful
  getFreshGoogleAccessToken, // Added for mark as read
  markEmailsAsReadAPI, // Placeholder for the actual API call function
  revokeGoogleAccess, // Add import for revokeGoogleAccess
  setGoogleServiceEnabledStatus, // Import the new function
  checkUserHasGoogleScopes // <<< IMPORT THE NEW HELPER
} from '../../../lib/googleApi'; // Corrected import path
import GmailBoard from './GmailBoard';
import GoogleAuthWarningModal from '../../common/GoogleAuthWarningModal';
import { EmailConnection } from './EmailConnection';

// Update the EmailConnectionProps interface to make onConnectGoogle a regular function
interface UpdatedEmailConnectionProps {
  setShowEmailPopup: React.Dispatch<React.SetStateAction<boolean>>;
  onConnectGoogle: () => void; // Changed from Promise<void> to void
  isConnectingGoogle?: boolean;
}

interface EmailControllerProps {
  showEmailPopup: boolean;
  setShowEmailPopup: React.Dispatch<React.SetStateAction<boolean>>;
  setToastText: React.Dispatch<React.SetStateAction<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>>;
  setShowToast: React.Dispatch<React.SetStateAction<boolean>>;
  onUnreadCountChange?: (count: number) => void; // Add the callback prop
}

export const EmailController: React.FC<EmailControllerProps> = ({
  showEmailPopup,
  setShowEmailPopup,
  setToastText,
  setShowToast,
  onUnreadCountChange // Destructure the prop
}) => {
  const [unreadEmails, setUnreadEmails] = useState<Email[]>([]);
  const [emailsLoading, setEmailsLoading] = useState(false);
  const [emailsConnected, setEmailsConnected] = useState(false);
  useEffect(() => { console.log("EmailController STATE CHANGE: emailsConnected:", emailsConnected); }, [emailsConnected]);
  const [initialLoadAttempted, setInitialLoadAttempted] = useState(false);
  const [emailsDisplayCount, setEmailsDisplayCount] = useState(5);
  const [markingAsRead, setMarkingAsRead] = useState(false);
  const [isConnectingGoogle, setIsConnectingGoogle] = useState(false);
  useEffect(() => { console.log("EmailController STATE CHANGE: isConnectingGoogle:", isConnectingGoogle); }, [isConnectingGoogle]);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [pendingAuthAction, setPendingAuthAction] = useState<'connect' | 'reconnect' | null>(null);

  // Reference for polling timer
  const pollingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const POLLING_INTERVAL = 1000; // 1 second

  // Renamed function, removed localStorage logic
  const loadInitialEmails = useCallback(async (): Promise<boolean> => {
    if (emailsLoading) return false;

    console.log("EmailController: Attempting initial email load...");
    // setIsConnectingGoogle is handled by the caller

    setEmailsLoading(true);
    setInitialLoadAttempted(true);
    setEmailsDisplayCount(5);

    try {
      const emails = await fetchUnreadEmails();

      if (emails === null) {
        console.log("EmailController: fetchUnreadEmails returned null, indicating connection failure or service disabled.");
        setUnreadEmails([]);
        setEmailsConnected(false);
        return false;
      }

      setUnreadEmails(emails);
      setEmailsConnected(true);
      console.log(`EmailController: Successfully loaded ${emails.length} unread emails.`);
      return true;

    } catch (error: any) {
      console.error("EmailController: Error in loadInitialEmails try block:", error);
      setEmailsConnected(false);
      setUnreadEmails([]);
      return false;
    } finally {
      setEmailsLoading(false);
      // IMPORTANT: setIsConnectingGoogle(false) is REMOVED from here.
    }
  }, [emailsLoading]);

  // Effect to attempt loading initial emails once on component mount
  useEffect(() => {
    const attemptInitialConnection = async () => {
      if (emailsConnected) {
        console.log("EmailController Mount: Already connected, ensuring isConnectingGoogle is false.");
        setIsConnectingGoogle(false);
        return;
      }

      console.log("EmailController Mount: Not connected. Setting isConnectingGoogle = true.");
      setIsConnectingGoogle(true);

      console.log("EmailController Mount: Awaiting loadInitialEmails().");
      await loadInitialEmails();
      console.log("EmailController Mount: loadInitialEmails() completed.");

      console.log("EmailController Mount: Setting isConnectingGoogle = false.");
      setIsConnectingGoogle(false);
    };

    attemptInitialConnection();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load emails on initial mount - ONLY use the effect with empty dependency array
  /* 
  useEffect(() => {
    // Attempt initial load only once
    if (!initialLoadAttempted) {
       loadInitialEmails();
    }
  }, [initialLoadAttempted]); // REMOVE THIS EFFECT - it might cause reruns
  */

  // Use this useEffect to load emails ONCE on mount -- REMOVE THIS
  /*
  useEffect(() => {
    console.log("EmailController: Mount useEffect triggered. Calling loadInitialEmails.");
    loadInitialEmails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Empty dependency array ensures this runs only once on mount.
  */

  // Effect for polling emails - COMMENTING OUT FOR NOW
  /*
  useEffect(() => {
    // Clear any existing timer before starting a new one or if disconnecting
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = null;
    }

    if (emailsConnected && initialLoadAttempted) { // Only poll if connected and initial load done
      console.log(`EmailController: Starting email polling every ${POLLING_INTERVAL / 1000 / 60} minutes.`);
      pollingTimerRef.current = setInterval(() => {
        console.log("EmailController: Polling for new emails...");
        // We don't want the loading spinner to show for background polls usually,
        // so loadInitialEmails should ideally handle an optional isBackgroundPoll param
        // For now, it will show the spinner.
        loadInitialEmails(); 
      }, POLLING_INTERVAL);
        } else {
      console.log("EmailController: Email polling stopped (disconnected or initial load not attempted).");
        }

    // Cleanup timer on component unmount or when dependencies change
    return () => {
      if (pollingTimerRef.current) {
        console.log("EmailController: Clearing email polling timer on cleanup.");
        clearInterval(pollingTimerRef.current);
        pollingTimerRef.current = null;
        }
    };
  }, [emailsConnected, initialLoadAttempted, loadInitialEmails]); // Add loadInitialEmails to deps
  */

  // Refresh emails manually - simplified
  const handleRefreshEmails = async () => {
    if (emailsLoading) return;
    console.log("EmailController: Handling manual email refresh...");
    await loadInitialEmails(); // Re-running load logic should be fine for manual refresh
  };

  // Mark all emails as read - NEEDS REFACTORING
  const handleMarkAllRead = async () => {
    if (unreadEmails.length === 0) {
      console.log("EmailController: No unread emails to mark as read.");
      setToastText({ type: 'error', message: 'No unread emails to mark as read.' });
      setShowToast(true);
      return;
    }
    if (markingAsRead) return;

    console.log("EmailController: Attempting to mark all unread emails as read...");
    setMarkingAsRead(true);

    const requiredScopesForAction = [...PROFILE_SCOPES, ...GMAIL_READONLY_SCOPES, ...GMAIL_MODIFY_SCOPES];

    try {
      const hasPermissions = await checkUserHasGoogleScopes(requiredScopesForAction);
      let tokenStillValid = false;
      let tokenForAPI: string | null = null;

      if (hasPermissions) {
        tokenForAPI = await getFreshGoogleAccessToken('gmail');
        if (tokenForAPI) {
          tokenStillValid = true;
        } else {
          console.log("[handleMarkAllRead] Scopes were present, but failed to get a fresh token (likely needs re-auth or service disabled).");
        }
      }

      if (!hasPermissions || !tokenStillValid) {
        console.log("[handleMarkAllRead] Insufficient permissions or token invalid/expired. Initiating Google Link flow for Gmail modify.");
        setToastText({ type: 'info', message: 'Updating permissions to modify emails...' });
        setShowToast(true);
        try {
          await initiateGoogleLink(requiredScopesForAction);
          setToastText({ type: 'info', message: 'Permissions updated. Please try marking emails as read again.' });
          setShowToast(true);
          setMarkingAsRead(false);
          return;
        } catch (linkError: any) {
          console.error("[handleMarkAllRead] Error during initiateGoogleLink for Gmail modify scopes:", linkError);
          setToastText({ type: 'error', message: linkError.message || 'Failed to obtain permissions to modify emails. Please try again.' });
          setShowToast(true);
          setMarkingAsRead(false);
          return;
        }
      }

      if (!tokenForAPI) {
        console.error("[handleMarkAllRead] Logic error: tokenForAPI is null despite tokenStillValid being true.");
        setToastText({ type: 'error', message: 'An unexpected error occurred. Please try again.' });
        setShowToast(true);
        setMarkingAsRead(false);
        return;
      }

      console.log(`EmailController: Permissions and token OK. Marking ${unreadEmails.length} emails as read.`);
      const emailIds = unreadEmails.map(email => email.id);
      const success = await markEmailsAsReadAPI(tokenForAPI, emailIds);

      if (success) {
        setUnreadEmails([]);
        setToastText({ type: 'success', message: 'Emails marked as read.' });
        console.log("EmailController: Successfully marked emails as read.");
      } else {
        setToastText({ type: 'error', message: 'Failed to mark emails as read.' });
        console.error("EmailController: Failed to mark emails as read (API call returned false).");
      }
      setShowToast(true);

    } catch (error: any) {
      console.error("EmailController: Error during mark all as read process (outer catch):", error);
      // This catch handles errors from checkUserHasGoogleScopes, getFreshGoogleAccessToken (if they throw),
      // or markEmailsAsReadAPI. Errors from initiateGoogleLink are handled in their specific catch blocks.
      if (error.message?.toLowerCase().includes("consent") || error.message?.toLowerCase().includes("denied")) {
        setToastText({ type: 'info', message: 'Permission to modify emails was not granted.' });
      } else if (error.message?.includes("401") || error.message?.includes("403") || error.message?.includes("token")) {
        setToastText({ type: 'error', message: `Authentication error: ${error.message}` });
        showGoogleReconnectToast();
      } else {
        setToastText({ type: 'error', message: `Error marking emails as read: ${error.message || 'Unknown error'}` });
      }
      setShowToast(true);
    } finally {
      setMarkingAsRead(false);
    }
  };

  // Listen for the event dispatched by googleApi.ts when token is invalid
  useEffect(() => {
    const handleGoogleTokenInvalid = () => {
      // console.log("EmailController: Received google_token_invalid event");
      setEmailsConnected(false);
      setUnreadEmails([]);
      // Toast should be handled by showGoogleReconnectToast directly or the calling function
      // Optional: Show specific UI prompt here if needed
    };

    window.addEventListener('google_token_invalid', handleGoogleTokenInvalid);
    return () => {
      window.removeEventListener('google_token_invalid', handleGoogleTokenInvalid);
    };
  }, []); // No dependencies needed if it only sets state based on event

  // Listen for the event dispatched by googleApi.ts when a new Gmail token is stored/updated
  useEffect(() => {
    const handleGmailTokenUpdate = () => {
      console.log("EmailController: Received gmailTokenUpdate event. Reloading initial emails.");
      loadInitialEmails(); // `loadInitialEmails` is defined in this component
    };

    window.addEventListener('gmailTokenUpdate', handleGmailTokenUpdate);

    // Cleanup listener on component unmount
    return () => {
      window.removeEventListener('gmailTokenUpdate', handleGmailTokenUpdate);
    };
    // Add loadInitialEmails to the dependency array, as it's defined in the component scope.
    // Ensure loadInitialEmails is wrapped in useCallback if it causes issues,
    // or if its own dependencies are stable, this should be fine.
  }, [loadInitialEmails]);

  const handleDisconnectGoogle = async () => {
    console.log("EmailController: User clicked Disconnect Gmail (feature toggle).");

    const { success, error } = await setGoogleServiceEnabledStatus('gmail', false);

    if (success) {
      setEmailsConnected(false);
      setUnreadEmails([]);
      setToastText({ type: 'success', message: 'Gmail feature disconnected.' });
      setShowToast(true);
    } else {
      console.error("EmailController: Failed to set Gmail enabled status to false in DB:", error);
      setToastText({ type: 'error', message: `Failed to disconnect Gmail: ${error || 'Unknown error'}` });
      setShowToast(true);
    }
    // Note: This does not revoke the actual Google token or affect Calendar's ability to use it.
  };

  // Use the standard Supabase flow initiator for reconnect
  const initiateReconnectGoogle = async () => {
    setShowEmailPopup(false);
    setIsConnectingGoogle(true); // Set immediately
    console.log("EmailController: User clicked Continue in warning modal for Gmail reconnect.");

    const { success: setStatusSuccess, error: setStatusError } = await setGoogleServiceEnabledStatus('gmail', true);

    if (!setStatusSuccess) {
      setToastText({ type: 'error', message: `Failed to enable Gmail service: ${setStatusError || 'Unknown error'}` });
      setShowToast(true);
      setIsConnectingGoogle(false); // Reset on this path
      return;
    }

    const emailsLoadedSuccessfully = await loadInitialEmails();

    if (emailsLoadedSuccessfully) {
      setToastText({ type: 'success', message: 'Gmail connected successfully!' });
      setShowToast(true);
      setIsConnectingGoogle(false); // Reset on this path
    } else {
      setToastText({ type: 'info', message: 'Redirecting to Google to authorize Gmail...' });
      setShowToast(true);
      try {
        await initiateGoogleLink([...PROFILE_SCOPES, ...GMAIL_READONLY_SCOPES]);
        // Assuming initiateGoogleLink redirects, otherwise setIsConnectingGoogle(false) would be needed here
        // if the user can cancel or it can complete without redirecting.
      } catch (linkError: any) {
        console.error("EmailController: Error initiating Google Link flow:", linkError);
        setToastText({ type: 'error', message: `Failed to start Google connection: ${linkError.message || 'Unknown error'}` });
        setShowToast(true);
        await setGoogleServiceEnabledStatus('gmail', false);
        setEmailsConnected(false);
        setIsConnectingGoogle(false); // Reset on this path
      }
    }
  };

  const initiateConnectGoogle = async () => {
    if (isConnectingGoogle) return;
    setShowEmailPopup(false);
    setIsConnectingGoogle(true); // Set immediately
    console.log("EmailController: User clicked Continue in warning modal for Gmail connection. Attempting to enable service and initiate linking.");

    const { success: setStatusSuccess, error: setStatusError } = await setGoogleServiceEnabledStatus('gmail', true);
    if (!setStatusSuccess) {
      setToastText({ type: 'error', message: `Failed to enable Gmail service: ${setStatusError || 'Unknown error'}` });
      setShowToast(true);
      setIsConnectingGoogle(false); // Reset on this path
      return;
    }

    try {
      await initiateGoogleLink([...PROFILE_SCOPES, ...GMAIL_READONLY_SCOPES]);
      // Assuming redirect. 
    } catch (error: any) {
      console.error("EmailController: Error initiating Google Link for Gmail:", error);
      setToastText({ type: 'error', message: `Failed to connect Google Account: ${error.message || 'Unknown error'}` });
      setShowToast(true);
      await setGoogleServiceEnabledStatus('gmail', false);
      setEmailsConnected(false);
      setIsConnectingGoogle(false); // Reset on this path
    }
  };

  const handleReconnectGoogle = () => {
    setShowWarningModal(true);
    setPendingAuthAction('reconnect');
  };

  const handleConnectGoogle = () => {
    setShowWarningModal(true);
    setPendingAuthAction('connect');
  };

  // New function to handle continue from warning modal
  const handleContinueFromWarning = () => {
    setShowWarningModal(false);
    if (pendingAuthAction === 'connect') {
      initiateConnectGoogle();
    } else if (pendingAuthAction === 'reconnect') {
      initiateReconnectGoogle();
    }
    setPendingAuthAction(null);
  };

  // Effect to notify parent about unread count changes
  useEffect(() => {
    if (onUnreadCountChange) {
      onUnreadCountChange(unreadEmails.length);
    }
  }, [unreadEmails, onUnreadCountChange]);

  // console.log(
  //   "EmailController RENDER: emailsConnected:", emailsConnected,
  //   "unreadEmails:", unreadEmails.length,
  //   "emailsLoading:", emailsLoading,
  //   "initialLoadAttempted:", initialLoadAttempted
  // );

  return (
    <>
      <GmailBoard
        unreadEmails={unreadEmails}
        emailsLoading={emailsLoading}
        isConnectingGoogle={isConnectingGoogle}
        emailsConnected={emailsConnected}
        emailsDisplayCount={emailsDisplayCount}
        setEmailsDisplayCount={setEmailsDisplayCount}
        markingAsRead={markingAsRead}
        onConnectGoogle={handleReconnectGoogle}
        onDisconnectGoogle={handleDisconnectGoogle}
        setToastText={setToastText}
        setShowToast={setShowToast}
        onRefreshEmails={handleRefreshEmails}
        onMarkAllRead={handleMarkAllRead}
        showEmailPopup={showEmailPopup}
        setShowEmailPopup={setShowEmailPopup}
      />

      {/* Google Auth Warning Modal */}
      <GoogleAuthWarningModal
        isOpen={showWarningModal}
        onClose={() => {
          setShowWarningModal(false);
          setPendingAuthAction(null);
        }}
        onContinue={handleContinueFromWarning}
        serviceName="Gmail"
        isLoading={isConnectingGoogle}
      />
    </>
  );
}; 