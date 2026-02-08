import React, { useState } from "react";
import { motion } from "framer-motion";
import { getSession } from "../../lib/supabase";
import { directGoogleAuth, GMAIL_READONLY_SCOPES, GMAIL_MODIFY_SCOPES } from "../../lib/googleApi";

interface EmailConnectionPopupProps {
  onClose: () => void;
}

export const EmailConnectionPopup: React.FC<EmailConnectionPopupProps> = ({
  onClose,
}) => {
  const [email, setEmail] = useState("");

  const handleConnectGoogle = async () => {
    try {
      console.log("Starting direct Google OAuth flow...");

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
          
          // Log the saving of information to help with debugging
          console.log("User data saved to localStorage before Google OAuth:", {
            userId: data.session.user.id,
            userEmail: data.session.user.email,
            hasAccessToken: !!data.session.access_token,
            hasRefreshToken: !!data.session.refresh_token
          });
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
      await directGoogleAuth([...GMAIL_READONLY_SCOPES, ...GMAIL_MODIFY_SCOPES]);

      // The OAuth redirect will happen automatically
    } catch (err) {
      console.error("Failed to connect Google account:", err);
      alert(
        "An error occurred while connecting your Google account. Please try again."
      );
    }
  };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Blurred, dark background */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose}></div>

      {/* Email connection modal */}
      <motion.div
        className="relative w-full max-w-[500px] z-10 overflow-hidden rounded-xl border border-gray-200 shadow-xl bg-white"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: "spring", bounce: 0.3 }}
      >
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b border-gray-200">
          <h2 className="text-3xl font-bold">Connect your email</h2>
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
              Outgoing communication will be sent from the associated email
              address.
            </li>
            <li className="text-base">
              Incoming emails from clients will automatically be imported into
              HoneyBook.
            </li>
            <li className="text-base">
              Get AI-powered relationship suggestions as they hit your inbox.
              (Google only)
            </li>
          </ul>

          <a href="#learn-more" className="text-blue-600 block mb-6">
            Learn more
          </a>

          {/* Google connect button */}
          <button
            className="w-full py-3 px-4 bg-white border border-gray-300 text-gray-700 rounded-lg font-medium mb-6 flex items-center justify-center"
            onClick={handleConnectGoogle}
          >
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
            CONNECT GOOGLE ACCOUNT
          </button>

          {/* OR divider */}
          <div className="flex items-center mb-6">
            <div className="flex-grow h-px bg-gray-300"></div>
            <span className="mx-4 text-gray-400 text-base">OR</span>
            <div className="flex-grow h-px bg-gray-300"></div>
          </div>

          {/* Email input */}
          <div className="mb-6">
            <input
              type="email"
              className="w-full p-3 border border-gray-300 rounded-lg text-base"
              placeholder="kalebrowland99@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Continue button */}
          <button className="w-full py-3 px-4 bg-black text-white rounded-lg font-medium mb-6">
            CONTINUE
          </button>

          {/* Privacy message */}
          <p className="text-sm text-gray-500 text-center">
            Your emails will never be seen by anyone or shared.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
};
