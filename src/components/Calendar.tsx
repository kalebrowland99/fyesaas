import React from "react";
import { useCalendar, type CalendarStatusFilter } from "../hooks/useCalendar";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Spinner from "./common/Spinner";
// import {
//   IconChevronLeft,
//   IconChevronRight,
//   IconRefresh,
// } from "@tabler/icons-react";

// Google Calendar color mapping
const getEventColors = (colorId?: string) => {
  switch (colorId) {
    case "1":
      return { bg: "bg-blue-100", accent: "bg-blue-500" };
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

interface CalendarProps {
  onConnectClick?: () => void;
  onDisconnectClick?: () => void;
  timeRange?: number;
  statusFilter?: CalendarStatusFilter;
  maxResults?: number;
}

export const Calendar: React.FC<CalendarProps> = ({
  onConnectClick,
  onDisconnectClick,
  timeRange = 7,
  statusFilter = "all",
  maxResults = 10,
}) => {
  const navigate = useNavigate();
  const { events, loading, error, isConnected, refresh, disconnect } =
    useCalendar({
      timeRange,
      statusFilter,
      maxResults,
    });

  const handleDisconnect = async () => {
    try {
      await disconnect();
      onDisconnectClick?.();
    } catch (error) {
      console.error("Error disconnecting calendar:", error);
      // The error will be handled by the useCalendar hook
    }
  };

  const handleOpenFullCalendar = () => {
    navigate("/calendar");
  };

  return (
    <div className="bg-white rounded-md shadow-sm p-4 flex flex-col min-h-[300px]">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold flex items-center gap-1">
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
        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <button
                className="text-blue-600 text-xs font-medium flex items-center gap-1 hover:text-blue-700"
                onClick={refresh}
              >
                {loading ? <Spinner size="h-4 w-4" /> : 
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className={loading ? "animate-spin" : ""}
                  >
                    <path
                      d="M13.65 2.35a8 8 0 1 0 0 11.3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M14 8H10.5M14 8L12 6M14 8L12 10"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                }
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1">
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Google_Calendar_icon_%282020%29.svg/2048px-Google_Calendar_icon_%282020%29.svg.png"
                alt="Google"
                className="w-5 h-5"
              />
              <img
                src="https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Outlook_app_icon.svg/2048px-Outlook_app_icon.svg.png"
                alt="Outlook"
                className="w-5 h-5"
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex-grow">
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <Spinner size="h-8 w-8" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-6">
            <div className="text-red-500 mb-4">{error}</div>
            {isConnected ? (
              <button
                onClick={handleDisconnect}
                className="text-sm text-red-600 hover:text-red-700"
              >
                Disconnect Calendar
              </button>
            ) : (
              <button
                onClick={onConnectClick}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                Connect Calendar
              </button>
            )}
          </div>
        ) : events.length > 0 ? (
          <div className="space-y-4">
            {events.map((event) => (
              <div
                key={event.id}
                className="border flex gap-4 rounded-lg p-3 hover:bg-gray-50 transition-colors"
              >
                {/* Date block */}
                <div
                  className={`gap-1 w-16 ${
                    getEventColors(event.colorId).bg
                  } p-1 rounded-md flex items-center h-16`}
                >
                  <span
                    className={`${
                      getEventColors(event.colorId).accent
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
                  <h3 className="font-semibold text-gray-900 text-base">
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
                    {new Date(
                      event.start.dateTime || event.start.date || ""
                    ).toLocaleString("en-US", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-6 gap-4">
            {isConnected ? (
              <>
                <svg
                  width="100px"
                  height="100px"
                  viewBox="0 0 1024 1024"
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M106.666667 810.666667V298.666667h810.666666v512c0 46.933333-38.4 85.333333-85.333333 85.333333H192c-46.933333 0-85.333333-38.4-85.333333-85.333333z"
                    fill="#CFD8DC"
                  />
                  <path
                    d="M917.333333 213.333333v128H106.666667v-128c0-46.933333 38.4-85.333333 85.333333-85.333333h640c46.933333 0 85.333333 38.4 85.333333 85.333333z"
                    fill="#F44336"
                  />
                  <path
                    d="M704 213.333333m-64 0a64 64 0 1 0 128 0 64 64 0 1 0-128 0Z"
                    fill="#B71C1C"
                  />
                  <path
                    d="M320 213.333333m-64 0a64 64 0 1 0 128 0 64 64 0 1 0-128 0Z"
                    fill="#B71C1C"
                  />
                  <path
                    d="M704 64c-23.466667 0-42.666667 19.2-42.666667 42.666667v106.666666c0 23.466667 19.2 42.666667 42.666667 42.666667s42.666667-19.2 42.666667-42.666667V106.666667c0-23.466667-19.2-42.666667-42.666667-42.666667zM320 64c-23.466667 0-42.666667 19.2-42.666667 42.666667v106.666666c0 23.466667 19.2 42.666667 42.666667 42.666667s42.666667-19.2 42.666667-42.666667V106.666667c0-23.466667-19.2-42.666667-42.666667-42.666667z"
                    fill="#B0BEC5"
                  />
                  <path
                    d="M277.333333 426.666667h85.333334v85.333333h-85.333334zM405.333333 426.666667h85.333334v85.333333h-85.333334zM533.333333 426.666667h85.333334v85.333333h-85.333334zM661.333333 426.666667h85.333334v85.333333h-85.333334zM277.333333 554.666667h85.333334v85.333333h-85.333334zM405.333333 554.666667h85.333334v85.333333h-85.333334zM533.333333 554.666667h85.333334v85.333333h-85.333334zM661.333333 554.666667h85.333334v85.333333h-85.333334zM277.333333 682.666667h85.333334v85.333333h-85.333334zM405.333333 682.666667h85.333334v85.333333h-85.333334zM533.333333 682.666667h85.333334v85.333333h-85.333334zM661.333333 682.666667h85.333334v85.333333h-85.333334z"
                    fill="#90A4AE"
                  />
                </svg>
                <p className="text-center text-base font-medium">
                  Your calendar is clear. <br /> Have a snack
                </p>
                <button
                  className="text-blue-600 text-xs font-medium flex items-center gap-1 hover:text-blue-700"
                  onClick={handleOpenFullCalendar}
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M2 2H14V14H2V2Z"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M2 6H14"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  Open Calendar
                </button>
              </>
            ) : (
              <div className="w-1/2 items-center flex flex-col gap-4">
                <p className="text-center text-base font-medium">
                  Book client meetings yourself or offer self-booking options
                </p>
                <button
                  className="text-black text-sm font-medium w-full bg-gray-100 hover:bg-gray-50 shadow-md hover:shadow-lg transition duration-200 ease-in-out p-2 uppercase"
                  onClick={onConnectClick}
                >
                  Connect Calendar
                </button>

                <a
                  onClick={onConnectClick}
                  className="cursor-pointer text-blue-600 hover:text-blue-800 underline"
                >
                  Create meeting
                </a>
              </div>
            )}
          </div>
        )}
      </div>

      {!loading && !error && (
        <div className="flex justify-center pt-4">
          <button
            className="text-sm font-medium flex items-center gap-1 text-blue-600 hover:text-blue-800"
            onClick={handleOpenFullCalendar}
          >
            Open Calendar <ArrowRight />
            Open Calendar
          </button>
        </div>
      )}
    </div>
  );
};
