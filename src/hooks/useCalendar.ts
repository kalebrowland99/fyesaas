import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase";
import {
  fetchCalendarEvents,
  getFreshGoogleAccessToken,
  setGoogleServiceEnabledStatus
} from "../lib/googleApi";

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  location?: string;
  attendees?: Array<{
    email: string;
    displayName?: string;
    responseStatus?: "needsAction" | "declined" | "tentative" | "accepted";
  }>;
  status: string;
  htmlLink: string;
  organizer: {
    email: string;
    displayName?: string;
  };
  recurrence?: string[];
  reminders: {
    useDefault: boolean;
    overrides: Array<{
      method: string;
      minutes: number;
    }>;
  };
  visibility: string;
  iCalUID: string;
  eventType: string;
  created: string;
  updated: string;
  colorId?: string;
  locked: boolean;
  privateCopy: boolean;
  source: {
    url?: string;
    title?: string;
  };
  attachments?: Array<{
    fileUrl: string;
    title: string;
    mimeType: string;
  }>;
  guestsCanSeeOtherGuests: boolean;
  guestsCanModify: boolean;
  guestsCanInviteOthers: boolean;
  projectId?: string;
  extendedProperties?: {
    shared?: { [key: string]: string };
    private?: { [key: string]: string };
  };
  hangoutLink?: string; // For Google Meet links
}

export type CalendarStatusFilter = "all" | "upcoming" | "past" | "cancelled";

interface UseCalendarOptions {
  timeRange?: number;
  statusFilter?: CalendarStatusFilter;
  maxResults?: number;
}

export const useCalendar = (options: UseCalendarOptions = {}) => {
  const { timeRange = 7, statusFilter = "all", maxResults = 10 } = options;

  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isConnectingManual, setIsConnectingManual] = useState(false); // For explicit connect action
  const [connectionManualError, setConnectionManualError] = useState<string | null>(null); // Error for explicit connect

  // Check if Google Calendar is connected by attempting to get a token
  const checkConnection = useCallback(async () => {
    console.log("useCalendar: Checking connection for Calendar service...");
    setLoading(true);
    try {
      const token = await getFreshGoogleAccessToken('calendar'); // Pass 'calendar' hint
      const isTokenAvailable = !!token;
      setIsConnected(isTokenAvailable);
      console.log(`useCalendar: Connection check result - isTokenAvailable: ${isTokenAvailable}`);
      if (!isTokenAvailable) {
        setEvents([]);
      }
      return isTokenAvailable;
    } catch (err) {
      console.error("useCalendar: Error checking calendar connection:", err);
      setIsConnected(false);
      setEvents([]);
      // getFreshGoogleAccessToken (with hint) should now handle errors like 'service disabled' gracefully
      // and not necessarily trigger a global 'google_token_invalid' if it's a specific service disable.
      // However, if the token is truly invalid for other reasons, that event might still be appropriate.
      // For now, let's rely on the updated getFreshGoogleAccessToken to manage toast/events for broad issues.
      // window.dispatchEvent(new Event('google_token_invalid')); 
      return false;
    } finally {
      setLoading(false);
    }
  }, []); // getFreshGoogleAccessToken is stable, so this useCallback is fine with empty deps for stability.

  // Fetch calendar events
  const fetchEvents = useCallback(async () => {
    // Ensure connected before fetching
    if (!isConnected) {
      console.log("useCalendar: Not connected, attempting to check connection before fetching events.");
      const stillConnected = await checkConnection();
      if (!stillConnected) {
        console.log("useCalendar: Still not connected after check, aborting fetchEvents.");
        setLoading(false); // Ensure loading is false if we abort early
        // No error message here as checkConnection handles its own errors
        // and UI should reflect isConnected state.
        return;
      }
      // If checkConnection re-established connection, isConnected state will be updated.
      // We can proceed if it's now true.
    }

    console.log("useCalendar: Fetching calendar events...");
    try {
      setLoading(true);
      setError(null);

      // fetchCalendarEvents should now internally use getFreshGoogleAccessToken
      const fetchedEvents = await fetchCalendarEvents({ // Pass options object
        timeRange,
        filterStatus: statusFilter,
        maxResults,
      });

      setEvents(fetchedEvents || []); // Ensure events is an array
      // setIsConnected(true); // Connection status should be set by checkConnection or if fetch succeeds
      if (fetchedEvents) { // If fetch was successful, we are connected
        setIsConnected(true);
      }
      console.log(`useCalendar: Successfully fetched ${fetchedEvents?.length || 0} events.`);
    } catch (err: any) {
      console.error("useCalendar: Error fetching calendar events:", err);
      // getFreshGoogleAccessToken (called by fetchCalendarEvents) should handle
      // token refresh issues and dispatch 'google_token_invalid' if it fails.
      // The event listener in CalendarController should pick this up.
      setError(err.message || "Failed to fetch calendar events. The connection might be lost.");
      setIsConnected(false); // Explicitly set to false on error
      setEvents([]); // Clear events on error
      // No need to remove localStorage token here, as we're not relying on it.
      // dispatchGoogleTokenInvalidEvent(); // Let googleApi handle this
    } finally {
      setLoading(false);
    }
  }, [isConnected, timeRange, statusFilter, maxResults, checkConnection]);

  // Disconnect Google Calendar
  const disconnect = useCallback(async () => {
    console.log("useCalendar: User clicked Disconnect Calendar.");

    // Call Edge Function to set is_calendar_enabled = false in user_google_tokens
    const { success, error: setErrorStatusError } = await setGoogleServiceEnabledStatus('calendar', false);

    if (success) {
      setEvents([]);
      setIsConnected(false);
      setError(null); // Clear any previous fetch errors
      console.log("useCalendar: Calendar feature disconnected (DB flag set to false).");
    } else {
      console.error("useCalendar: Failed to set calendar enabled status to false in DB:", setErrorStatusError);
      // UI should provide feedback via CalendarController's toast
    }
    // Return success status for the controller to act upon (e.g., show toast)
    return { success, error: setErrorStatusError };
  }, []);

  // Connect Google Calendar (explicit action)
  const connect = useCallback(async (): Promise<{ success: boolean; error?: string; reauthRequired?: boolean }> => {
    console.log("useCalendar: User clicked Connect Calendar.");
    setIsConnectingManual(true);
    setConnectionManualError(null);

    // 1. Set is_calendar_enabled = true in DB
    const { success: setStatusSuccess, error: setStatusError } = await setGoogleServiceEnabledStatus('calendar', true);

    if (!setStatusSuccess) {
      console.error("useCalendar: Failed to set calendar enabled status to true in DB:", setStatusError);
      setConnectionManualError(setStatusError || "Failed to enable calendar service.");
      setIsConnectingManual(false);
      return { success: false, error: setStatusError || "Failed to enable calendar service." };
    }

    // 2. Try to get a token and verify its suitability for Calendar
    console.log("useCalendar: Calendar service enabled in DB. Verifying token for calendar access...");
    try {
      const token = await getFreshGoogleAccessToken('calendar');

      if (token) {
        // Perform a lightweight API call to check if the token has calendar scopes
        console.log("useCalendar: Token obtained, performing lightweight calendar API test call.");
        const testResponse = await fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList?maxResults=1", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });

        if (testResponse.ok) {
          console.log("useCalendar: Calendar API test call successful. Token has calendar scopes.");
          setIsConnected(true); // Now we are more confident it's connected for calendar
          await fetchEvents(); // Fetch actual events
          setIsConnectingManual(false);
          console.log("useCalendar: Calendar connected and events fetched successfully.");
          return { success: true };
        } else {
          // Token was valid but lacked calendar scopes or other issue with test call
          const testErrorText = await testResponse.text();
          console.warn(`useCalendar: Calendar API test call failed (Status: ${testResponse.status}). Token might lack scopes. Error: ${testErrorText}`);
          setIsConnected(false);
          setIsConnectingManual(false);
          return { success: false, error: `Token validation failed for Calendar (Status: ${testResponse.status}). Please re-authenticate.`, reauthRequired: true };
        }
      } else {
        // getFreshGoogleAccessToken failed to return a token (e.g., refresh failed, service explicitly disabled after flag set - unlikely here)
        console.log("useCalendar: getFreshGoogleAccessToken('calendar') returned null. Full OAuth re-authentication required.");
        setIsConnected(false);
        setIsConnectingManual(false);
        return { success: false, error: "Failed to obtain a valid token for Calendar. Please re-authenticate.", reauthRequired: true };
      }
    } catch (err: any) {
      // Catch errors from getFreshGoogleAccessToken or the test fetch call itself
      console.error("useCalendar: Error during token verification or test API call:", err);
      setIsConnected(false);
      setConnectionManualError(err.message || "Error verifying calendar connection.");
      setIsConnectingManual(false);
      return { success: false, error: err.message || "Error verifying calendar connection.", reauthRequired: true };
    }
  }, [fetchEvents]); // fetchEvents is a dependency because it's called on success

  // Refresh events
  const refresh = useCallback(() => {
    console.log("useCalendar: Refresh triggered.");
    if (!isConnected) {
      console.log("useCalendar: Not connected, attempting connection check first for refresh.");
      checkConnection().then(successfullyConnected => {
        if (successfullyConnected) {
          console.log("useCalendar: Connection re-established, now fetching events for refresh.");
          fetchEvents();
        } else {
          console.log("useCalendar: Still not connected after check, refresh aborted.");
          setEvents([]); // Clear events if not connected
        }
      });
    } else {
      fetchEvents();
    }
  }, [isConnected, checkConnection, fetchEvents]);

  // Initial check and fetch when the hook is first used
  useEffect(() => {
    console.log("useCalendar: Initial mount effect. Checking connection...");
    checkConnection().then((successfullyConnected) => {
      if (successfullyConnected) {
        console.log("useCalendar: Initial connection successful, fetching events.");
        fetchEvents(); // fetchEvents will use the now true isConnected state
      } else {
        console.log("useCalendar: Initial connection failed. Events will not be fetched.");
        // setEvents([]); // checkConnection already clears events on failure
        // No need to explicitly set isConnected to false, checkConnection does that.
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Dependencies: checkConnection and fetchEvents are stable due to useCallback
  // However, to be safe and adhere to exhaustive-deps for initial setup, include them
  // or ensure their stability allows omitting. For a one-time setup, often empty array is intended.
  // Given their useCallback definitions, they should be stable. Let's use empty for one-time run.

  return {
    events,
    loading,
    error,
    isConnected,
    refresh,
    disconnect,
    connect,
    isConnecting: isConnectingManual,
    connectionError: connectionManualError,
  };
};
