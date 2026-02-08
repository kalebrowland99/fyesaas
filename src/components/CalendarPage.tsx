import React, { useEffect, useState, useCallback, ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent as apiDeleteCalendarEvent,
  initiateGoogleLink,
  setGoogleServiceEnabledStatus,
  CALENDAR_READONLY_SCOPES,
  CALENDAR_EVENTS_SCOPES,
  PROFILE_SCOPES,
  checkUserHasGoogleScopes,
  getFreshGoogleAccessToken
} from "../lib/googleApi";
import { CalendarEvent } from "../hooks/useCalendar";
// import {
//   IconPlus,
//   ChevronLeft,
//   ChevronRight,
//   RefreshCw,
//   ChevronDown,
// } from "@tabler/icons-react";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Calendar as CalendarIcon,
  Menu as MenuIcon
} from "lucide-react";
import EventModal from "./EventModal";
import { CalendarConnectionPopup } from "./dashboard/CalendarConnectionPopup";
import EventTooltip from "./EventTooltip";
import { supabase } from "../lib/supabase";
import Spinner from "./common/Spinner";
import ConfirmDeleteDialog from "./common/ConfirmDeleteDialog";

// Define Project interface if not already globally available
interface Project {
  id: string;
  project_name: string;
}

type ViewMode = "month" | "week";
// Remove CalendarCategory and CalendarFilter types
// type CalendarCategory = "booked" | "meetings" | "payments" | "tentative";
// 
// interface CalendarFilter {
//   categories: CalendarCategory[];
//   sessionTypes: string[];
//   accounts: string[];
// }

const CalendarPage: React.FC = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(
    null
  );
  const [showConnectionPopup, setShowConnectionPopup] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastActionTime, setLastActionTime] = useState<number>(0);
  // Remove filters state
  // const [filters, setFilters] = useState<CalendarFilter>({
  //   categories: ["booked", "meetings", "payments", "tentative"],
  //   sessionTypes: ["consultation"],
  //   accounts: [],
  // });
  const [tooltipEvent, setTooltipEvent] = useState<CalendarEvent | null>(null);
  const [tooltipPosition, setTooltipPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);

  // State for projects
  const [projects, setProjects] = useState<Project[]>([]);

  // State for sidebar tab and Google section expansion
  const [activeSidebarTab, setActiveSidebarTab] = useState<'calendar' | 'scheduler'>('calendar');
  const [isGoogleSectionOpen, setIsGoogleSectionOpen] = useState(true);

  // State for toast notifications
  const [toastText, setToastText] = useState<{ type: 'success' | 'error' | 'info', message: string } | null>(null);
  const [showToast, setShowToast] = useState<boolean>(false);

  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);
  const [eventToDeleteSummary, setEventToDeleteSummary] = useState<string | undefined>(undefined);
  const [isDeletingEvent, setIsDeletingEvent] = useState(false);

  // Add mobile view detection
  const [isMobileView, setIsMobileView] = useState(window.innerWidth < 768);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const ACTION_COOLDOWN = 1000; // 1 second cooldown between actions

  const checkActionCooldown = (): boolean => {
    const now = Date.now();
    if (now - lastActionTime < ACTION_COOLDOWN) {
      return false;
    }
    setLastActionTime(now);
    return true;
  };

  const fetchEvents = useCallback(async () => {
    try {
      console.log("[CalendarPage] Attempting to fetch calendar events...");
      const fetchedEvents = await fetchCalendarEvents({
        timeRange: 30,
        filterStatus: "all",
        maxResults: 100,
      });

      setEvents(fetchedEvents);
      setIsConnected(true);
      setError(null);
      console.log("[CalendarPage] Successfully fetched events:", fetchedEvents.length);
    } catch (error) {
      console.error("[CalendarPage] Error fetching calendar events:", error);
      setError(
        error instanceof Error ? error.message : "Failed to load calendar"
      );
      setIsConnected(false);
    }
  }, []);

  const refreshEvents = useCallback(async () => {
    if (!checkActionCooldown()) {
      return; // Prevent rapid refreshes
    }
    setIsRefreshing(true);
    await fetchEvents();
    setIsRefreshing(false);
  }, [fetchEvents]);

  const initializeCalendar = useCallback(async () => {
    setIsLoading(true);
    
    // Add a small delay to show the page immediately, then load data
    setTimeout(async () => {
      await fetchEvents();
      setIsLoading(false);
    }, 100);
  }, [fetchEvents]);

  useEffect(() => {
    // Show the page immediately, then initialize
    setIsLoading(false);
    
    // Defer heavy initialization
    const timer = setTimeout(() => {
      initializeCalendar();
    }, 200);

    // Fetch projects in background
    const fetchProjects = async () => {
      try {
        // Assuming you have a 'projects' table with 'id' and 'project_name'
        const { data, error } = await supabase.from('projects').select('id, project_name');
        if (error) throw error;
        if (data) {
          setProjects(data as Project[]);
          console.log("[CalendarPage] Successfully fetched projects:", data.length);
        }
      } catch (err) {
        console.error("[CalendarPage] Error fetching projects:", err);
        // Optionally set an error state or toast for project fetching failure
        setProjects([]); // Ensure projects is an empty array on error
      }
    };

          // Defer projects fetch too
      const projectsTimer = setTimeout(() => {
        fetchProjects();
      }, 500);

      // Check for any pending event that was interrupted by OAuth flow
      const checkForPendingEvent = () => {
      try {
        // Check for pending new event
        const pendingEventJson = localStorage.getItem('pendingCalendarEvent');
        if (pendingEventJson) {
          console.log('[CalendarPage] Found pending new event data from previous session');
          const pendingEvent = JSON.parse(pendingEventJson);

          // Only proceed if we have the required scopes now (after OAuth redirect)
          checkUserHasGoogleScopes([...PROFILE_SCOPES, ...CALENDAR_READONLY_SCOPES, ...CALENDAR_EVENTS_SCOPES])
            .then(hasScopes => {
              if (hasScopes) {
                // We can now auto-create the pending event
                console.log('[CalendarPage] User now has required scopes, auto-creating pending event:', pendingEvent);
                createCalendarEvent(pendingEvent)
                  .then(() => {
                    setToastText({ type: 'success', message: 'Your event has been created successfully!' });
                    setShowToast(true);
                    refreshEvents();
                    // Clear the pending event after successful creation
                    localStorage.removeItem('pendingCalendarEvent');
                  })
                  .catch(err => {
                    console.error('[CalendarPage] Error auto-creating pending event:', err);
                    setToastText({
                      type: 'error',
                      message: 'Failed to create your pending event. Please try again.'
                    });
                    setShowToast(true);
                  });
              } else {
                console.log('[CalendarPage] User still lacks required scopes even after OAuth redirect');
                // Keep the pending event in localStorage for next attempt
              }
            });
        }

        // Check for pending event update
        const pendingUpdateJson = localStorage.getItem('pendingCalendarEventUpdate');
        if (pendingUpdateJson) {
          console.log('[CalendarPage] Found pending event update from previous session');
          const pendingUpdate = JSON.parse(pendingUpdateJson);
          const { id, eventData } = pendingUpdate;

          // Only proceed if we have the required scopes now (after OAuth redirect)
          checkUserHasGoogleScopes([...PROFILE_SCOPES, ...CALENDAR_READONLY_SCOPES, ...CALENDAR_EVENTS_SCOPES])
            .then(hasScopes => {
              if (hasScopes) {
                // We can now auto-update the pending event
                console.log('[CalendarPage] User now has required scopes, auto-updating event:', id, eventData);
                updateCalendarEvent(id, eventData)
                  .then(() => {
                    setToastText({ type: 'success', message: 'Your event has been updated successfully!' });
                    setShowToast(true);
                    refreshEvents();
                    // Clear the pending update after successful update
                    localStorage.removeItem('pendingCalendarEventUpdate');
                  })
                  .catch(err => {
                    console.error('[CalendarPage] Error auto-updating event:', err);
                    setToastText({
                      type: 'error',
                      message: 'Failed to update your event. Please try again.'
                    });
                    setShowToast(true);
                  });
              } else {
                console.log('[CalendarPage] User still lacks required scopes even after OAuth redirect');
                // Keep the pending update in localStorage for next attempt
              }
            });
        }
      } catch (e) {
        console.error('[CalendarPage] Error processing pending event/update:', e);
        // Clean up potentially corrupted data
        localStorage.removeItem('pendingCalendarEvent');
        localStorage.removeItem('pendingCalendarEventUpdate');
      }
    };

    // Check for pending events when connected
    const checkPendingTimer = setTimeout(() => {
      if (isConnected) {
        checkForPendingEvent();
      }
    }, 1000);

    // Cleanup timers
    return () => {
      clearTimeout(timer);
      clearTimeout(projectsTimer);
      clearTimeout(checkPendingTimer);
    };

    const handleTokenInvalid = () => {
      console.log("[CalendarPage] Received google_token_invalid event. Setting isConnected to false.");
      setIsConnected(false);
    };

    const handleCalendarTokenUpdate = () => {
      console.log("[CalendarPage] Received calendarTokenUpdate event. Re-initializing calendar.");
      initializeCalendar();
      setTimeout(() => checkForPendingEvent(), 500); // Defer pending event check
    };

    window.addEventListener('google_token_invalid', handleTokenInvalid);
    window.addEventListener('calendarTokenUpdate', handleCalendarTokenUpdate);

    return () => {
      window.removeEventListener('google_token_invalid', handleTokenInvalid);
      window.removeEventListener('calendarTokenUpdate', handleCalendarTokenUpdate);
    };
  }, [initializeCalendar]); // Simplified dependencies
  
  // Add resize effect for mobile view detection
  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setShowMobileMenu(false); // Hide mobile menu when switching to desktop
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay();
  };

  const getEventsForDate = (date: Date) => {
    return events.filter((event) => {
      const eventDate = event.start.date
        ? new Date(event.start.date)
        : event.start.dateTime
          ? new Date(event.start.dateTime)
          : null;

      if (!eventDate) return false;

      return (
        eventDate.getDate() === date.getDate() &&
        eventDate.getMonth() === date.getMonth() &&
        eventDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentDate((prev) => {
      const newDate = new Date(prev);
      if (direction === "prev") {
        newDate.setMonth(prev.getMonth() - 1);
      } else {
        newDate.setMonth(prev.getMonth() + 1);
      }
      return newDate;
    });
  };

  const handleEventClick = (event: CalendarEvent, e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    // Cooldown check is handled by the individual actions (edit/delete) from the tooltip now.

    const targetElement = e.currentTarget as HTMLElement;
    const rect = targetElement.getBoundingClientRect();

    // Different tooltip behavior for mobile vs desktop
    if (isMobileView) {
      // On mobile, directly open the edit modal instead of showing tooltip
      setSelectedEvent(event);
      setShowEventModal(true);
      return;
    }

    // Desktop tooltip positioning
    const TOOLTIP_WIDTH = 400; // From EventTooltip's w-[400px] class
    const TOOLTIP_HORIZONTAL_OFFSET = 20; // Desired gap between event and tooltip
    const APPROX_TOOLTIP_HEIGHT = 280; // Approximate height for vertical check, adjust as needed

    let posX = rect.right + TOOLTIP_HORIZONTAL_OFFSET;
    let posY = rect.top + rect.height / 2; // Center of the tooltip vertically aligned with center of event

    // Check for horizontal overflow and adjust to the left if needed
    if (posX + TOOLTIP_WIDTH > window.innerWidth) {
      posX = rect.left - TOOLTIP_WIDTH - TOOLTIP_HORIZONTAL_OFFSET;
    }
    // Ensure posX is not less than 0 (e.g. if window is very narrow)
    if (posX < TOOLTIP_HORIZONTAL_OFFSET) {
      posX = TOOLTIP_HORIZONTAL_OFFSET;
    }

    // Basic vertical adjustment to keep tooltip within viewport
    // Top of tooltip is posY - APPROX_TOOLTIP_HEIGHT / 2
    // Bottom of tooltip is posY + APPROX_TOOLTIP_HEIGHT / 2
    if (posY - APPROX_TOOLTIP_HEIGHT / 2 < 0) { // Too high, align top of tooltip with top of viewport
      posY = APPROX_TOOLTIP_HEIGHT / 2;
    } else if (posY + APPROX_TOOLTIP_HEIGHT / 2 > window.innerHeight) { // Too low, align bottom of tooltip with bottom of viewport
      posY = window.innerHeight - APPROX_TOOLTIP_HEIGHT / 2;
    }

    setTooltipPosition({
      x: posX,
      y: posY,
    });
    setTooltipEvent(event);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        tooltipEvent &&
        !(e.target as HTMLElement).closest(".event-tooltip")
      ) {
        setTooltipEvent(null);
        setTooltipPosition(null);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [tooltipEvent]);

  const handleAddEvent = async (eventData: Omit<CalendarEvent, "id">) => {
    if (!checkActionCooldown()) return;

    // Basic validation first
    if (!eventData.summary?.trim()) {
      setError("Event title is required.");
      return;
    }
    if (!eventData.start?.dateTime && !eventData.start?.date) {
      setError("Invalid event start date/time.");
      return;
    }
    if (!eventData.end?.dateTime && !eventData.end?.date) {
      setError("Invalid event end date/time.");
      return;
    }

    // Store event data in localStorage before potential redirect
    try {
      localStorage.setItem('pendingCalendarEvent', JSON.stringify(eventData));
      console.log('[handleAddEvent] Stored pending event data in localStorage:', eventData);
    } catch (e) {
      console.warn('[handleAddEvent] Failed to store pending event in localStorage:', e);
      // Continue anyway - worst case user will need to re-enter data
    }

    const requiredScopesForAction = [...PROFILE_SCOPES, ...CALENDAR_READONLY_SCOPES, ...CALENDAR_EVENTS_SCOPES];

    try {
      const hasPermissions = await checkUserHasGoogleScopes(requiredScopesForAction);
      let tokenStillValid = false;
      if (hasPermissions) {
        // If scopes are present, try to get a token to see if auth is still valid
        // getFreshGoogleAccessToken will attempt a refresh if necessary.
        // If it returns null, it means refresh failed or service disabled.
        const token = await getFreshGoogleAccessToken('calendar');
        if (token) {
          tokenStillValid = true;
        } else {
          console.log("[handleAddEvent] Scopes were present, but failed to get a fresh token (likely needs re-auth or service disabled).");
        }
      }

      if (!hasPermissions || !tokenStillValid) {
        console.log("[handleAddEvent] Insufficient permissions or token invalid/expired. Initiating Google Link flow for event creation.");
        setToastText({ type: 'info', message: 'Updating permissions for calendar event management...' });
        setShowToast(true);
        try {
          await initiateGoogleLink(requiredScopesForAction);
          // After redirection, the user will need to click "add event" again.
          // A more sophisticated UX could store the pending event and re-trigger, but this is simpler for now.
          // We can show a toast to guide the user.
          // Note: initiateGoogleLink redirects, so code after it in this path might not execute immediately.
          // To be safe, we return here and expect the user to retry after re-auth.
          setToastText({ type: 'info', message: 'Permissions updated. Please try adding your event again.' });
          setShowToast(true);
          return;
        } catch (linkError: any) {
          console.error("[handleAddEvent] Error during initiateGoogleLink for event scopes:", linkError);
          setError(linkError.message || "Failed to obtain necessary permissions from Google. Please try again.");
          setShowToast(true);
          return;
        }
      }

      // If we are here, we have the scopes and a fresh token should be obtainable by createCalendarEvent
      console.log("[handleAddEvent] Permissions and token OK. Calling createCalendarEvent with data:", eventData);
      await createCalendarEvent(eventData); // This function should internally use getFreshGoogleAccessToken
      await refreshEvents();
      setShowEventModal(false);
      setSelectedEvent(null);
      setError(null);
      setToastText({ type: 'success', message: 'Event created successfully!' });
      setShowToast(true);
      // Clear stored event data after successful creation
      localStorage.removeItem('pendingCalendarEvent');

    } catch (error) {
      // This catch is for errors from checkUserHasGoogleScopes, getFreshGoogleAccessToken (if not caught above), or createCalendarEvent
      console.error("[handleAddEvent] Error creating event:", error);
      // Avoid overwriting specific errors from initiateGoogleLink if possible
      if (!error) { // Check if error is already set by a more specific catch
        setError(error instanceof Error ? error.message : "Failed to create event");
      }
      setShowToast(true); // Ensure toast visibility for errors
    }
  };

  const handleUpdateEvent = async (eventData: Omit<CalendarEvent, "id">) => {
    if (!checkActionCooldown()) return;
    if (!selectedEvent?.id) {
      setError("No event selected for update.");
      setShowToast(true);
      return;
    }

    // Store event data and ID in localStorage before potential redirect
    try {
      localStorage.setItem('pendingCalendarEventUpdate', JSON.stringify({
        id: selectedEvent.id,
        eventData
      }));
      console.log('[handleUpdateEvent] Stored pending event update in localStorage:', selectedEvent.id, eventData);
    } catch (e) {
      console.warn('[handleUpdateEvent] Failed to store pending event update in localStorage:', e);
      // Continue anyway - worst case user will need to re-enter data
    }

    const requiredScopesForAction = [...PROFILE_SCOPES, ...CALENDAR_READONLY_SCOPES, ...CALENDAR_EVENTS_SCOPES];

    try {
      const hasPermissions = await checkUserHasGoogleScopes(requiredScopesForAction);
      let tokenStillValid = false;
      if (hasPermissions) {
        const token = await getFreshGoogleAccessToken('calendar');
        if (token) {
          tokenStillValid = true;
        } else {
          console.log("[handleUpdateEvent] Scopes were present, but failed to get a fresh token.");
        }
      }

      if (!hasPermissions || !tokenStillValid) {
        console.log("[handleUpdateEvent] Insufficient permissions or token invalid. Initiating Google Link flow.");
        setToastText({ type: 'info', message: 'Updating permissions for calendar event management...' });
        setShowToast(true);
        try {
          await initiateGoogleLink(requiredScopesForAction);
          setToastText({ type: 'info', message: 'Permissions updated. Please try updating your event again.' });
          setShowToast(true);
          return;
        } catch (linkError: any) {
          console.error("[handleUpdateEvent] Error during initiateGoogleLink for event scopes:", linkError);
          setError(linkError.message || "Failed to obtain necessary permissions from Google. Please try again.");
          setShowToast(true);
          return;
        }
      }

      console.log("[handleUpdateEvent] Permissions and token OK. Calling updateCalendarEvent for event:", selectedEvent.id, "with data:", eventData);
      await updateCalendarEvent(selectedEvent.id, eventData);
      await refreshEvents();
      setShowEventModal(false);
      setSelectedEvent(null);
      setError(null);
      setToastText({ type: 'success', message: 'Event updated successfully!' });
      setShowToast(true);
      // Clear stored event update data after successful update
      localStorage.removeItem('pendingCalendarEventUpdate');
    } catch (error) {
      console.error("[handleUpdateEvent] Error updating event:", error);
      if (!error) { setError(error instanceof Error ? error.message : "Failed to update event"); }
      setShowToast(true);
    }
  };

  const openDeleteEventDialog = (event: CalendarEvent) => {
    setConfirmDeleteEventId(event.id);
    setEventToDeleteSummary(event.summary);
    setTooltipEvent(null);
  };

  const performDeleteEvent = async () => {
    if (!confirmDeleteEventId) {
      setError("No event ID specified for deletion.");
      setShowToast(true);
      setConfirmDeleteEventId(null);
      setEventToDeleteSummary(undefined);
      return;
    }

    setIsDeletingEvent(true);
    const requiredScopesForAction = [...PROFILE_SCOPES, ...CALENDAR_READONLY_SCOPES, ...CALENDAR_EVENTS_SCOPES];

    try {
      const hasPermissions = await checkUserHasGoogleScopes(requiredScopesForAction);
      let tokenStillValid = false;
      if (hasPermissions) {
        const token = await getFreshGoogleAccessToken('calendar');
        if (token) {
          tokenStillValid = true;
        } else {
          console.log("[performDeleteEvent] Scopes were present, but failed to get a fresh token.");
        }
      }

      if (!hasPermissions || !tokenStillValid) {
        console.log("[performDeleteEvent] Insufficient permissions or token invalid. Initiating Google Link flow.");
        setToastText({ type: 'info', message: 'Updating permissions for calendar event management...' });
        setShowToast(true);
        try {
          await initiateGoogleLink(requiredScopesForAction);
          setToastText({ type: 'info', message: 'Permissions updated. Please try deleting your event again.' });
          setShowToast(true);
          setConfirmDeleteEventId(null);
          setEventToDeleteSummary(undefined);
          return;
        } catch (linkError: any) {
          console.error("[performDeleteEvent] Error during initiateGoogleLink for event scopes:", linkError);
          setError(linkError.message || "Failed to obtain necessary permissions from Google. Please try again.");
          setShowToast(true);
          setConfirmDeleteEventId(null);
          setEventToDeleteSummary(undefined);
          return;
        }
      }

      console.log("[performDeleteEvent] Permissions and token OK. Calling apiDeleteCalendarEvent for event:", confirmDeleteEventId);
      await apiDeleteCalendarEvent(confirmDeleteEventId);
      await refreshEvents();
      setError(null);
      setToastText({ type: 'success', message: `Event "${eventToDeleteSummary || 'Unknown Event'}" deleted successfully!` });
      setShowToast(true);
    } catch (error) {
      console.error("[performDeleteEvent] Error deleting event:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to delete event";
      setError(errorMessage);
      setToastText({ type: 'error', message: errorMessage });
      setShowToast(true);
    } finally {
      setIsDeletingEvent(false);
      setConfirmDeleteEventId(null);
      setEventToDeleteSummary(undefined);
    }
  };

  const handleEventSubmit = async (eventData: Omit<CalendarEvent, "id">) => {
    if (!checkActionCooldown()) return;

    if (selectedEvent) {
      await handleUpdateEvent(eventData);
    } else {
      await handleAddEvent(eventData);
    }
  };

  const handleConnectCalendar = async () => {
    setError(null);
    setIsLoading(true);
    console.log("[CalendarPage] Connect Calendar button clicked. Attempting to enable service and initiate linking.");

    try {
      const { success: setStatusSuccess, error: setStatusError } = await setGoogleServiceEnabledStatus('calendar', true);

      if (!setStatusSuccess) {
        console.error("[CalendarPage] Failed to set calendar enabled status to true in DB:", setStatusError);
        setError(setStatusError || "Failed to enable calendar service in settings.");
        setIsLoading(false);
        return;
      }
      console.log("[CalendarPage] Calendar service enabled in DB. Now initiating Google Link flow for CALENDAR READONLY scopes.");

      // Request only READONLY scopes initially
      await initiateGoogleLink([...PROFILE_SCOPES, ...CALENDAR_READONLY_SCOPES]);
      // After successful linking, the page will likely reload or a token update event will trigger fetching events.
      // No explicit fetchEvents() here to avoid race conditions with redirect and token storage.
      // setIsLoading(false); // This will be reset by page navigation or if an error occurs below.

    } catch (err: any) {
      console.error("[CalendarPage] Error during Google Calendar connection initiation:", err);
      setError(err.message || "Failed to start Google Calendar connection. Please try again.");
      // If linking fails, revert the enabled status
      await setGoogleServiceEnabledStatus('calendar', false);
      setIsConnected(false);
      setIsLoading(false);
    }
  };

  // Show loading only for initial connection check, not for the whole page
  if (isLoading && !isConnected && !error) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="h-8 w-8" />
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-gray-50 p-4 sm:p-6">
        <div className="text-center bg-white p-6 sm:p-10 rounded-lg shadow-xl max-w-md w-full">
          <h2 className="text-2xl sm:text-3xl font-semibold text-gray-800 mb-4">
            Connect your calendar
          </h2>
          <p className="text-gray-600 mb-6">
            Connect your calendar to view and manage your events seamlessly.
          </p>
          <ul className="text-left text-gray-600 mb-8 space-y-2 list-disc list-inside">
            <li>Sync your calendar to avoid scheduling conflicts.</li>
            <li>Automatically add client meetings to your calendar.</li>
            <li>Get reminders for upcoming appointments and deadlines.</li>
          </ul>
          <button
            onClick={handleConnectCalendar}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg shadow-md transition duration-150 ease-in-out flex items-center justify-center space-x-2"
          >
            <CalendarIcon className="w-5 h-5" />
            <span>Connect Google Calendar</span>
          </button>
          {error && <p className="text-red-500 mt-4 text-sm">{error}</p>}
          <p className="mt-6 text-xs text-gray-500">
            We only access your calendar to check availability and add events.
            Your data is never shared.
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-screen p-4">
        <div className="text-red-500 mb-4 text-center">{error}</div>
        <button
          onClick={() => navigate("/create")}
          className="text-blue-600 hover:text-blue-700 font-medium"
        >
          Return to Chat
        </button>
      </div>
    );
  }

  const daysInMonth = getDaysInMonth(currentDate);
  const firstDayOfMonth = getFirstDayOfMonth(currentDate);
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <div className="h-screen bg-gray-50 flex flex-col">
      {/* Main Calendar Area - Ensure it takes full width now */}
      <div className="flex-1 flex flex-col">
        {/* Calendar Header - Made responsive */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center justify-between w-full sm:w-auto mb-4 sm:mb-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigateMonth("prev")}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-semibold">
                {currentDate.toLocaleString("default", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <button
                onClick={() => navigateMonth("next")}
                className="p-1 hover:bg-gray-100 rounded"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
            
            {/* Mobile menu toggle */}
            {isMobileView && (
              <button
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-md"
              >
                <MenuIcon className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Calendar controls - Show directly on desktop, conditionally on mobile */}
          <div className={`flex items-center gap-4 ${isMobileView && !showMobileMenu ? 'hidden' : 'flex'} 
            ${isMobileView ? 'flex-col w-full items-start space-y-3 sm:flex-row sm:items-center sm:space-y-0' : ''}`}>
            <button
              onClick={refreshEvents}
              disabled={isRefreshing}
              className="p-1 hover:bg-gray-100 rounded"
              title="Refresh calendar"
            >
              <RefreshCw
                className={`w-5 h-5 ${isRefreshing ? "animate-spin" : ""}`}
              />
            </button>
            <span className="text-sm text-gray-600">
              {Intl.DateTimeFormat().resolvedOptions().timeZone}
            </span>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50"
            >
              TODAY
            </button>
            {/* Only show viewMode selector on desktop */}
            {!isMobileView && (
              <select
                value={viewMode}
                onChange={(e) => setViewMode(e.target.value as ViewMode)}
                className="border border-gray-300 rounded px-2 py-1"
              >
                <option value="month">Month</option>
                <option value="week">Week</option>
              </select>
            )}
          </div>
        </div>

        {/* Calendar Grid - Updated for responsiveness */}
        <div className="flex-1 p-2 sm:p-4 overflow-x-hidden overflow-y-auto">
          {viewMode === "month" ? (
            <div className="grid grid-cols-7 gap-px border-l border-gray-200 bg-gray-200 w-full">
              {/* Day of week headers - made more compact on mobile */}
              {weekDays.map((day) => (
                <div key={day} className="bg-gray-100 p-1 sm:p-2 text-center text-xs sm:text-sm font-medium text-gray-700">
                  {isMobileView ? day.substring(0, 1) : day}
                </div>
              ))}
              
              {Array.from({ length: getFirstDayOfMonth(currentDate) }).map(
                (_, i) => (
                  <div
                    key={`empty-prev-${i}`}
                    className="bg-gray-50 h-16 sm:h-24 md:h-32"
                  />
                )
              )}
              {Array.from({ length: getDaysInMonth(currentDate) }).map(
                (_, day) => {
                  const date = new Date(
                    currentDate.getFullYear(),
                    currentDate.getMonth(),
                    day + 1
                  );
                  const dayEvents = getEventsForDate(date);
                  return (
                    <div
                      key={day}
                      className={`relative bg-white p-1 sm:p-2 h-16 sm:h-24 md:h-32 overflow-auto group hover:bg-sky-50 transition-colors duration-150 ${selectedDate?.toDateString() === date.toDateString()
                        ? "bg-sky-100"
                        : ""
                        }`}
                      onClick={() => {
                        if (!checkActionCooldown()) return;
                        setSelectedDate(date);
                        setSelectedEvent(null);
                      }}
                    >
                      <time
                        dateTime={date.toISOString()}
                        className={`text-xs sm:text-sm font-medium ${isToday(date)
                          ? "text-blue-600 font-bold"
                          : "text-gray-700"
                          }`}
                      >
                        {day + 1}
                      </time>
                      <div className="mt-1 space-y-1">
                        {dayEvents.slice(0, isMobileView ? 1 : 3).map((event) => (
                          <div
                            key={event.id}
                            className="text-xs p-1 rounded bg-blue-500 text-white truncate cursor-pointer hover:bg-blue-600"
                            onClick={(e) => handleEventClick(event, e)}
                          >
                            {event.summary}
                          </div>
                        ))}
                        {dayEvents.length > (isMobileView ? 1 : 3) && (
                          <div className="text-xs text-gray-500 mt-1">
                            + {dayEvents.length - (isMobileView ? 1 : 3)} more
                          </div>
                        )}
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!checkActionCooldown()) return;
                          setSelectedDate(date);
                          setSelectedEvent(null);
                          setShowEventModal(true);
                        }}
                        className="absolute bottom-1 right-1 w-6 h-6 sm:w-8 sm:h-8 bg-green-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-150 hover:bg-green-600 flex items-center justify-center"
                        aria-label="Add event"
                      >
                        <Plus size={isMobileView ? 14 : 16} />
                      </button>
                    </div>
                  );
                }
              )}
              {Array.from({
                length:
                  (7 -
                    ((getFirstDayOfMonth(currentDate) +
                      getDaysInMonth(currentDate)) %
                      7)) %
                  7,
              }).map((_, i) => (
                <div
                  key={`empty-next-${i}`}
                  className="bg-gray-50 h-16 sm:h-24 md:h-32"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-7 gap-px bg-gray-200 w-full">
              {/* Week day headers */}
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div
                  key={day}
                  className="bg-white p-1 sm:p-2 text-center text-xs sm:text-sm font-medium text-gray-600"
                >
                  {isMobileView ? day.substring(0, 1) : day}
                </div>
              ))}

              {/* Calendar days */}
              {Array.from({ length: 42 }, (_, i) => {
                const date = new Date(
                  currentDate.getFullYear(),
                  currentDate.getMonth(),
                  i - getFirstDayOfMonth(currentDate) + 1
                );
                const isCurrentMonth = date.getMonth() === currentDate.getMonth();
                const isToday = date.toDateString() === new Date().toDateString();
                const dayEvents = getEventsForDate(date);

                return (
                  <div
                    key={i}
                    onClick={() => {
                      setSelectedDate(date);
                      setShowEventModal(true);
                    }}
                    className={`bg-white min-h-[50px] sm:min-h-[80px] md:min-h-[120px] p-1 sm:p-2 ${isCurrentMonth ? "" : "text-gray-400"
                      } ${isToday ? "bg-blue-50" : ""} hover:bg-gray-50`}
                  >
                    <div className="text-xs sm:text-sm font-medium mb-1">{date.getDate()}</div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, isMobileView ? 1 : 3).map((event) => (
                        <div
                          key={event.id}
                          onClick={(e) => handleEventClick(event, e)}
                          className={`text-xs p-1 rounded truncate cursor-pointer
                            ${event.colorId === "1"
                              ? "bg-blue-100 text-blue-800 hover:bg-blue-200"
                              : "bg-gray-100 text-gray-800 hover:bg-gray-200"
                            }`}
                        >
                          {!event.start.date && isMobileView ? (
                            <span className="font-medium">{event.summary}</span>
                          ) : (
                            <>
                              {!event.start.date && (
                                <span className="mr-1">
                                  {new Date(event.start.dateTime!).toLocaleTimeString(
                                    "en-US",
                                    {
                                      hour: "numeric",
                                      minute: "2-digit",
                                    }
                                  )}
                                </span>
                              )}
                              {event.summary}
                            </>
                          )}
                        </div>
                      ))}
                      {dayEvents.length > (isMobileView ? 1 : 3) && (
                        <div className="text-xs text-gray-500">
                          + {dayEvents.length - (isMobileView ? 1 : 3)} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modals and Tooltips */}
      {tooltipEvent && tooltipPosition && (
        <EventTooltip
          event={tooltipEvent}
          position={tooltipPosition}
          projects={projects}
          onClose={() => setTooltipEvent(null)}
          onEdit={() => {
            setSelectedEvent(tooltipEvent);
            setShowEventModal(true);
            setTooltipEvent(null);
          }}
          onDelete={async () => {
            if (tooltipEvent) {
              openDeleteEventDialog(tooltipEvent);
            }
          }}
        />
      )}

      <EventModal
        isOpen={showEventModal}
        onClose={() => {
          setShowEventModal(false);
          setSelectedEvent(null);
          setTooltipEvent(null);
        }}
        onSubmit={handleEventSubmit}
        event={selectedEvent || undefined}
        selectedDate={selectedDate || undefined}
        projects={projects}
      />

      {showConnectionPopup && (
        <CalendarConnectionPopup
          onClose={() => setShowConnectionPopup(false)}
        />
      )}

      {/* Toast Notification Simple Implementation */}
      {showToast && toastText && (
        <div
          className="fixed bottom-4 left-1/2 -translate-x-1/2 p-3 px-4 rounded-lg shadow-lg z-50 max-w-[90%] sm:max-w-md text-sm"
          style={{
            backgroundColor: toastText.type === 'error' ? '#f8d7da' : toastText.type === 'success' ? '#d4edda' : '#cce5ff',
            color: toastText.type === 'error' ? '#721c24' : toastText.type === 'success' ? '#155724' : '#004085',
          }}
          onClick={() => setShowToast(false)} // Allow closing toast on click
        >
          {toastText.message}
        </div>
      )}

      <ConfirmDeleteDialog
        isOpen={!!confirmDeleteEventId}
        onClose={() => {
          setConfirmDeleteEventId(null);
          setEventToDeleteSummary(undefined);
        }}
        onConfirm={performDeleteEvent}
        itemName={eventToDeleteSummary}
        title="Delete Calendar Event"
        isDeleting={isDeletingEvent}
        message={
          <p className="mb-4 text-sm text-gray-600">
            Are you sure you want to delete the event: <span className="font-semibold">{eventToDeleteSummary || 'this event'}</span>?
            This action cannot be undone.
          </p>
        }
      />

    </div>
  );
};

export default CalendarPage;

const isToday = (date: Date): boolean => {
  const today = new Date();
  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
};
