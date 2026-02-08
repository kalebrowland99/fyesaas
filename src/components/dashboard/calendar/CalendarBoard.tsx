import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { RotateCw } from "lucide-react";
import { CalendarEvent } from "../../../hooks/useCalendar";
import { CalendarConnection } from "./CalendarConnection";
import EmptyState from '../../common/EmptyState';
import { CalendarCardIcon } from '../icons';
import InfoIconWithTooltip from '../../common/InfoIconWithTooltip';
import Spinner from '../../common/Spinner';

// Google Calendar color mapping
const getEventColors = (colorId?: string) => {
  switch (colorId) {
    case "1":
      return { bg: "bg-gray-100", accent: "bg-gray-500" };
    case "2":
      return { bg: "bg-green-100", accent: "bg-green-500" };
    case "3":
      return { bg: "bg-purple-100", accent: "bg-purple-500" };
    case "4":
      return { bg: "bg-red-100", accent: "bg-red-500" };
    case "5":
      return { bg: "bg-yellow-100", accent: "bg-yellow-500" };
    case "6":
      return { bg: "bg-orange-100", accent: "bg-orange-500" };
    case "7":
      return { bg: "bg-cyan-100", accent: "bg-cyan-500" };
    case "8":
      return { bg: "bg-pink-100", accent: "bg-pink-500" };
    case "9":
      return { bg: "bg-indigo-100", accent: "bg-indigo-500" };
    case "10":
      return { bg: "bg-teal-100", accent: "bg-teal-500" };
    default:
      return { bg: "bg-gray-100", accent: "bg-gray-500" };
  }
};

interface CalendarBoardProps {
  events: CalendarEvent[];
  loading: boolean;
  error: string | null;
  onDisconnect: () => void;
  onRefresh: () => void;
  onViewFullCalendar: () => void;
  isConnected: boolean;
  onConnect: () => void;
  isConnecting?: boolean;
}

export const CalendarBoard: React.FC<CalendarBoardProps> = ({
  events,
  loading,
  error,
  onDisconnect,
  onRefresh,
  onViewFullCalendar,
  isConnected,
  onConnect,
  isConnecting,
}) => {
  return (
    <div id="calendar-section" className="bg-white rounded-md shadow-sm p-4 flex flex-col">
      <div className="flex justify-between items-center mb-4 flex-shrink-0">
        <h2 className="text-lg font-medium flex items-center gap-1">
          Calendar
          <InfoIconWithTooltip tooltipText="Upcoming events and meetings synced from your connected Google Calendar." />
        </h2>
        {(isConnected || isConnecting) && (
          <div className="flex items-center space-x-3">
            {isConnected && !isConnecting && !loading && (
              <button
                onClick={onRefresh}
                title="Refresh events"
                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
              >
                <RotateCw className="h-4 w-4" />
              </button>
            )}
            {(isConnected || isConnecting) && (
              <button
                onClick={onDisconnect}
                className="px-2 sm:px-3 py-1 sm:py-1.5 bg-red-500 text-white rounded-md text-[10px] sm:text-xs hover:bg-red-600 transition-colors"
              >
                Disconnect Calendar
              </button>
            )}
          </div>
        )}
      </div>

      {/* Content Section */}
      <div className="flex-grow min-h-0 overflow-y-auto">
        {isConnecting ? (
          // Initial connection phase - centered
          <div className="h-full flex flex-col justify-center items-center">
            <Spinner size="h-10 w-10" />
            <p className="mt-2 text-gray-600">Connecting to Calendar...</p>
          </div>
        ) : !isConnected ? (
          // Not connecting, and not connected: Show EmptyState to connect - centered
          <div className="h-full flex flex-col justify-center items-center">
            <EmptyState
              icon={<CalendarCardIcon />}
              description="Connect your Google Calendar to see upcoming events and meetings."
              buttonText={"Connect Calendar"}
              onButtonClick={onConnect}
            />
          </div>
        ) : loading ? (
          // Connected, but loading new event data (e.g., after refresh) - centered
          <div className="h-full flex flex-col justify-center items-center">
            <Spinner size="h-8 w-8" />
            <p className="mt-2 text-gray-600">Connecting to Calendar...</p>
          </div>
        ) : error ? (
          // Error display - centered
          <div className="h-full flex flex-col justify-center items-center text-center px-2">
            <div className="text-red-500 mb-4">Error fetching calendar events: {error}</div>
            <button onClick={onRefresh} className="text-sm text-gray-700 hover:text-black hover:underline">Try Again</button>
          </div>
        ) : events.length > 0 ? (
          // Connected, events loaded - list handles its own layout
          // The self-start and w-full h-full on the inner div might be redundant if EmailList-like component handles this
          <div className="space-y-3">
            {events.map((event) => (
              <div
                key={event.id}
                className="border flex gap-4 rounded-lg p-3 hover:bg-gray-50 transition-colors"
              >
                {/* Date block */}
                <div
                  className={`gap-1 w-16 ${getEventColors(event.colorId).bg
                    } p-1 rounded-md flex items-center h-16`}
                >
                  <span
                    className={`${getEventColors(event.colorId).accent
                      } w-1 h-full rounded-full`}
                  />
                  <div className="flex flex-col w-full justify-center items-center">
                    <p className="text-base flex items-center gap-1 font-semibold">
                      {new Date(
                        event.start.dateTime || event.start.date || ""
                      ).toLocaleString("en-US", {
                        day: "numeric",
                      })}
                    </p>
                    <p className="text-xs flex items-center gap-1 font-medium tracking-wide uppercase">
                      {new Date(
                        event.start.dateTime || event.start.date || ""
                      ).toLocaleString("en-US", {
                        month: "long",
                      })}
                    </p>
                  </div>
                </div>

                {/* Event details */}
                <div className="flex flex-col gap-1 flex-1 h-fit my-auto">
                  <h3 className="font-medium text-gray-900 text-base">
                    {event.summary}
                  </h3>
                  {event.attendees && event.attendees.length > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-500 font-medium">
                        {event.attendees
                          .filter(
                            (attendee) => attendee.responseStatus !== "declined"
                          )
                          .map((attendee) => {
                            const name =
                              attendee.displayName ||
                              attendee.email.split("@")[0];
                            return name;
                          })
                          .join(", ")}
                      </span>
                    </div>
                  )}
                  {event.recurrence && event.recurrence.length > 0 && (
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-500 font-medium">
                        Recurring event
                      </span>
                    </div>
                  )}
                </div>

                {/* Time */}
                <div className="flex items-center justify-end">
                  <span className="text-sm text-gray-500 font-medium">
                    {event.start.dateTime
                      ? new Date(event.start.dateTime).toLocaleString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                      : "All day"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<CalendarCardIcon />}
            description="No upcoming events found in the selected range."
            buttonText="View Full Calendar"
            onButtonClick={onViewFullCalendar}
          />
        )}
      </div>

      {!loading && !error && events.length > 0 && (
        <div className="pt-2 mt-auto text-center flex-shrink-0">
          <a
            href="/calendar"
            onClick={(e) => { e.preventDefault(); onViewFullCalendar(); }}
            className="text-sm text-gray-700 hover:text-black hover:underline"
          >
            View full calendar →
          </a>
        </div>
      )}
    </div>
  );
}; 