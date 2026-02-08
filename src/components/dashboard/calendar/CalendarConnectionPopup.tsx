import React, { useState } from "react";
import { motion } from "framer-motion";
import { getSession } from "../../../lib/supabase";
import { CALENDAR_EVENTS_SCOPES, CALENDAR_READONLY_SCOPES, directGoogleAuth, validateToken } from "../../../lib/googleApi";
import Spinner from "../../common/Spinner";
import GoogleAuthWarningModal from "../../common/GoogleAuthWarningModal";

interface CalendarConnectionPopupProps {
  onClose: () => void;
  onConnect?: () => void;
}

export const CalendarConnectionPopup: React.FC<CalendarConnectionPopupProps> = ({
  onClose,
  onConnect
}) => {
  const [loading, setLoading] = useState(false);
  const [showWarningModal, setShowWarningModal] = useState(false);

  const initiateGoogleConnection = async () => {
    try {
      setLoading(true);
      
      // First check if we already have a token
      const existingToken = localStorage.getItem("gummybook_google_token");
      if (existingToken) {
        // We already have a token, so let's validate it instead of reconnecting
        console.log("Already have a Google token, checking if it's valid...");
        
        // Validate the token
        const isValid = await validateToken(existingToken);
        if (isValid) {
          console.log("Existing token is still valid, no need to reconnect");
          onClose(); // Close the popup since we're already connected
          return;
        } else {
          console.log("Existing token is invalid, will reconnect");
          // Clear the invalid token
          localStorage.removeItem("gummybook_google_token");
        }
      }

      console.log("Starting direct Google OAuth flow for Calendar...");

      // Save user info to localStorage before redirecting
      const { data } = await getSession();
      if (data?.session?.user) {
        // Save essential user data
        localStorage.setItem("user_id", data.session.user.id);
        localStorage.setItem("user_email", data.session.user.email || "");

        // Save auth tokens to restore session if needed
        try {
          localStorage.setItem(
            "gummybook_session_auth_token",
            data.session.access_token
          );
          localStorage.setItem(
            "gummybook_session_refresh_token",
            data.session.refresh_token || ""
          );
        } catch (e) {
          console.error("Could not save session tokens:", e);
        }

        // Ensure we have a valid Supabase session before redirecting
        console.log("Valid session confirmed before Google connection");
      } else {
        console.error("No valid session found before connecting Google");
        alert("You must be logged in to connect your Google account");
        return;
      }

      // Use our direct OAuth flow
      await directGoogleAuth([...CALENDAR_READONLY_SCOPES, ...CALENDAR_EVENTS_SCOPES]);

      // The OAuth redirect will happen automatically
      
      if (onConnect) {
        onConnect();
      }
      
      onClose();
    } catch (err) {
      console.error("Failed to connect Google Calendar:", err);
      alert("An error occurred while connecting your Google Calendar. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleConnectGoogle = () => {
    // Show the warning modal instead of immediately connecting
    setShowWarningModal(true);
  };

  return (
    <>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Blurred, dark background */}
        <div className="absolute inset-0 bg-black/60" onClick={onClose}></div>

        {/* Calendar connection modal */}
        <motion.div
          className="relative w-full max-w-[500px] z-10 overflow-hidden rounded-xl border border-gray-200 shadow-xl bg-white"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: "spring", bounce: 0.3 }}
        >
          {/* Header */}
          <div className="flex justify-between items-center p-5 border-b border-gray-200">
            <h2 className="text-3xl font-bold">Connect your calendar</h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M6 18L18 6M6 6L18 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <div className="p-6">
            {/* Bullet points */}
            <ul className="list-disc pl-6 mb-6 space-y-4">
              <li className="text-base">
                Sync your calendar to avoid scheduling conflicts.
              </li>
              <li className="text-base">
                Automatically add client meetings to your calendar.
              </li>
              <li className="text-base">
                Get reminders for upcoming appointments and deadlines.
              </li>
            </ul>

            {/* Google connect button */}
            <button
              className="w-full py-3 px-4 bg-white border border-gray-300 text-gray-700 rounded-lg font-medium mb-6 flex items-center justify-center"
              onClick={handleConnectGoogle}
              disabled={loading}
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <Spinner size="h-5 w-5" />
                  <span className="ml-2">Connecting...</span>
                </span>
              ) : (
                <>
                  <svg className="w-5 h-5 mr-2" viewBox="0 0 48 48">
                    <path
                      fill="#FFC107"
                      d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z"
                    />
                    <path
                      fill="#FF3D00"
                      d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z"
                    />
                    <path
                      fill="#4CAF50"
                      d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z"
                    />
                    <path
                      fill="#1976D2"
                      d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z"
                    />
                  </svg>
                  CONNECT GOOGLE CALENDAR
                </>
              )}
            </button>

            {/* Privacy message */}
            <p className="text-sm text-gray-500 text-center">
              We only access your calendar to check availability and add events. Your data is never shared.
            </p>
          </div>
        </motion.div>
      </motion.div>

      {/* Google Auth Warning Modal */}
      <GoogleAuthWarningModal
        isOpen={showWarningModal}
        onClose={() => setShowWarningModal(false)}
        onContinue={() => {
          setShowWarningModal(false);
          initiateGoogleConnection();
        }}
        serviceName="Calendar"
        isLoading={loading}
      />
    </>
  );
}; 