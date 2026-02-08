import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";
import { validateToken, tryRefreshGoogleToken } from "../lib/googleApi";
import Spinner from "../components/common/Spinner";

const EmbeddedCalendar: React.FC = () => {
  const [calendarUrl, setCalendarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const initializeCalendar = async () => {
      try {
        // Get the current session
        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError || !session) {
          throw new Error("No active session");
        }

        // Get the Google token from localStorage
        let token = localStorage.getItem("gummybook_google_token");

        if (!token) {
          throw new Error("No Google Calendar token found");
        }

        // Validate the token
        const isValid = await validateToken(token);
        if (!isValid) {
          // Try to refresh the token
          const userId = localStorage.getItem("gummybook_google_user_id");
          if (!userId) {
            throw new Error("No user ID found for token refresh");
          }

          const refreshedToken = await tryRefreshGoogleToken(userId);
          if (!refreshedToken) {
            throw new Error("Failed to refresh Google Calendar token");
          }
          token = refreshedToken;
        }

        // Get the user's email from localStorage
        const userEmail = localStorage.getItem("gummybook_google_email");
        if (!userEmail) {
          throw new Error("No Google Calendar email found");
        }

        // Construct the Google Calendar embed URL with proper parameters
        const calendarUrl = `https://calendar.google.com/calendar/embed?src=${encodeURIComponent(
          userEmail
        )}&ctz=UTC&token=${encodeURIComponent(
          token
        )}&showTitle=0&showNav=1&showDate=1&showPrint=0&showTabs=1&showCalendars=1&showTz=0`;

        setCalendarUrl(calendarUrl);
      } catch (err) {
        console.error("Error initializing calendar:", err);
        setError(
          err instanceof Error ? err.message : "Failed to load calendar"
        );
      } finally {
        setLoading(false);
      }
    };

    initializeCalendar();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="text-red-500 mb-4">{error}</div>
        <button
          onClick={() => navigate("/create")}
          className="text-blue-600 hover:text-blue-700"
        >
          Return to Chat
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-medium">Google Calendar</h1>
          <button
            onClick={() => navigate("/create")}
            className="text-gray-600 hover:text-gray-900"
          >
            Back to Chat
          </button>
        </div>
      </header>

      <div className="p-6">
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {calendarUrl && (
            <iframe
              src={calendarUrl}
              style={{ width: "100%", height: "calc(100vh - 200px)" }}
              frameBorder="0"
              scrolling="no"
              title="Google Calendar"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default EmbeddedCalendar;
