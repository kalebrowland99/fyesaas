import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCalendar } from "../../../hooks/useCalendar";
import { CalendarBoard } from "./CalendarBoard";
import {
  connectGoogleAccount,
  initiateGoogleLink,
  CALENDAR_READONLY_SCOPES,
  CALENDAR_EVENTS_SCOPES,
  PROFILE_SCOPES
} from "../../../lib/googleApi";
import GoogleAuthWarningModal from "../../common/GoogleAuthWarningModal";

interface CalendarControllerProps {
  setToastText: React.Dispatch<React.SetStateAction<{ type: 'success' | 'error' | 'info', message: string } | null>>;
  setShowToast: React.Dispatch<React.SetStateAction<boolean>>;
}

export const CalendarController: React.FC<CalendarControllerProps> = ({
  setToastText,
  setShowToast
}) => {
  const navigate = useNavigate();
  const [timeRange, setTimeRange] = useState(7);
  const [statusFilter, setStatusFilter] = useState<'all' | 'upcoming' | 'past' | 'cancelled'>('all');
  const [maxResults, setMaxResults] = useState(10);
  const [showAuthWarningModal, setShowAuthWarningModal] = useState(false);

  // Use the custom calendar hook
  const {
    events,
    loading,
    error,
    isConnected,
    refresh,
    disconnect,
    connect: connectCalendarService,
    isConnecting: isCalendarConnecting,
    connectionError: calendarConnectionError
  } = useCalendar({
    timeRange,
    statusFilter,
    maxResults
  });

  // Add event listener for localStorage changes
  useEffect(() => {
    // Custom event for calendar token updates
    const handleCalendarTokenUpdate = () => {
      console.log("Calendar token updated, refreshing events");
      refresh();
    };

    window.addEventListener("calendarTokenUpdate", handleCalendarTokenUpdate);

    // Google OAuth redirect callback handler
    const handlePostGoogleAuth = () => {
      // Check if we have a new token after OAuth flow
      const token = localStorage.getItem("gummybook_google_token");

      if (token && !isConnected) {
        console.log("Detected Google Calendar connection after redirect");
        refresh();

        // Show success toast
        setToastText({
          type: 'success',
          message: 'Calendar connected successfully!'
        });
        setShowToast(true);
      }
    };

    // Check if we just returned from Google OAuth flow
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get("google_auth") === "success") {
      handlePostGoogleAuth();

      // Clean URL parameters after processing
      window.history.replaceState({}, document.title, window.location.pathname);
    }

    // Cleanup event listener
    return () => {
      window.removeEventListener("calendarTokenUpdate", handleCalendarTokenUpdate);
    };
  }, [isConnected, refresh]);

  const handleDisconnectCalendar = async () => {
    const { success, error: disconnectError } = await disconnect();
    if (success) {
      setToastText({
        type: 'success',
        message: 'Calendar disconnected successfully'
      });
    } else {
      setToastText({
        type: 'error',
        message: `Failed to disconnect calendar: ${disconnectError || 'Unknown error'}`
      });
    }
    setShowToast(true);
  };

  // Function to actually initiate connection after warning modal
  const initiateConnectCalendar = async () => {
    console.log("CalendarController: Card 'Connect Calendar' button clicked.");

    // Call the connect function from useCalendar
    const { success, error: connectError, reauthRequired } = await connectCalendarService();

    if (success) {
      setToastText({ type: 'success', message: 'Calendar connected successfully!' });
      setShowToast(true);
    } else {
      if (reauthRequired) {
        console.log("CalendarController: Connection requires re-authentication. Initiating Google account linking flow for READONLY calendar access...");
        setToastText({ type: 'info', message: connectError || 'Redirecting to Google to link your account for calendar access...' });
        setShowToast(true);
        try {
          await initiateGoogleLink([...PROFILE_SCOPES, ...CALENDAR_READONLY_SCOPES]);
        } catch (oauthError: any) {
          console.error("CalendarController: Error during initiateGoogleLink():", oauthError);
          setToastText({ type: 'error', message: oauthError.message || 'Failed to initiate Google account linking for calendar.' });
          setShowToast(true);
        }
      } else {
        // Generic error from connectCalendarService (e.g., failed to set flag in DB)
        setToastText({ type: 'error', message: connectError || 'Failed to connect calendar.' });
        setShowToast(true);
      }
    }
  };

  // This function is passed to CalendarBoard for its connect button - now shows the warning modal
  const handleConnectCalendar = () => {
    setShowAuthWarningModal(true);
  };

  const handleOpenFullCalendar = () => {
    navigate("/calendar");
  };

  // Render the CalendarBoard, which will internally handle showing CalendarConnection
  return (
    <>
      <CalendarBoard
        events={events}
        loading={loading} // from useCalendar, for event fetching
        error={error}     // from useCalendar, for event fetching
        isConnected={isConnected} // from useCalendar
        isConnecting={isCalendarConnecting} // Pass the connection attempt loading state
        onConnect={handleConnectCalendar} // This will show the warning modal
        onDisconnect={handleDisconnectCalendar}
        onRefresh={refresh}
        onViewFullCalendar={handleOpenFullCalendar}
      />

      {/* Google Auth Warning Modal */}
      <GoogleAuthWarningModal
        isOpen={showAuthWarningModal}
        onClose={() => setShowAuthWarningModal(false)}
        onContinue={() => {
          setShowAuthWarningModal(false);
          initiateConnectCalendar();
        }}
        serviceName="Calendar"
        isLoading={isCalendarConnecting}
      />

      {/* Calendar Connection Popup - REMOVED for direct connection flow from card */}
      {/* {showCalendarPopup && (
        <CalendarConnectionPopup 
          onClose={() => setShowCalendarPopup(false)}
          onConnect={async () => { ...popup logic removed... }}
        />
      )} */}
    </>
  );
}; 