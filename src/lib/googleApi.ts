import { supabase } from "./supabase";
import { CalendarEvent, CalendarStatusFilter } from "../hooks/useCalendar";
import { fetchWithRetry, RateLimitError } from "../utils/apiUtils";
import { type Email } from "../lib/email";

// Scopes needed for Google API access
export const PROFILE_SCOPES = [
  "email",
  "profile",
  "openid"
];
export const GMAIL_READONLY_SCOPES = [
  "https://www.googleapis.com/auth/gmail.readonly"
];
export const GMAIL_MODIFY_SCOPES = [
  "https://www.googleapis.com/auth/gmail.modify"
];
export const GMAIL_SEND_SCOPES = [
  "https://www.googleapis.com/auth/gmail.send"
];
export const CALENDAR_READONLY_SCOPES = [
  "https://www.googleapis.com/auth/calendar.readonly"
];
export const CALENDAR_EVENTS_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events"
];

// Google Client ID from environment variables
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// Rate limiting for token refresh attempts
const TOKEN_REFRESH_RATE_LIMIT = {
  maxAttempts: 3,
  timeWindow: 60000, // 1 minute
  attempts: new Map<string, { count: number; firstAttempt: number }>()
};

// Circuit breaker for Edge Function failures
const EDGE_FUNCTION_CIRCUIT_BREAKER = {
  failureThreshold: 3,
  resetTimeout: 300000, // 5 minutes
  failures: 0,
  lastFailureTime: 0,
  isOpen: false
};

// Function to check if we should attempt token refresh
const shouldAttemptTokenRefresh = (serviceHint?: string): boolean => {
  const key = serviceHint || 'default';
  const now = Date.now();
  const attempts = TOKEN_REFRESH_RATE_LIMIT.attempts.get(key);
  
  if (!attempts) {
    TOKEN_REFRESH_RATE_LIMIT.attempts.set(key, { count: 1, firstAttempt: now });
    return true;
  }
  
  // Reset if time window has passed
  if (now - attempts.firstAttempt > TOKEN_REFRESH_RATE_LIMIT.timeWindow) {
    TOKEN_REFRESH_RATE_LIMIT.attempts.set(key, { count: 1, firstAttempt: now });
    return true;
  }
  
  // Check if we've exceeded max attempts
  if (attempts.count >= TOKEN_REFRESH_RATE_LIMIT.maxAttempts) {
    console.warn(`Token refresh rate limit exceeded for ${key}. Waiting before next attempt.`);
    return false;
  }
  
  // Increment attempt count
  attempts.count++;
  return true;
};

// Function to reset rate limit for a service (call when user manually reconnects)
export const resetTokenRefreshRateLimit = (serviceHint?: string) => {
  const key = serviceHint || 'default';
  TOKEN_REFRESH_RATE_LIMIT.attempts.delete(key);
};

// Function to check if circuit breaker is open
const isCircuitBreakerOpen = (): boolean => {
  if (!EDGE_FUNCTION_CIRCUIT_BREAKER.isOpen) {
    return false;
  }
  
  // Check if reset timeout has passed
  const now = Date.now();
  if (now - EDGE_FUNCTION_CIRCUIT_BREAKER.lastFailureTime > EDGE_FUNCTION_CIRCUIT_BREAKER.resetTimeout) {
    console.log('Circuit breaker reset timeout reached, attempting to close circuit');
    EDGE_FUNCTION_CIRCUIT_BREAKER.isOpen = false;
    EDGE_FUNCTION_CIRCUIT_BREAKER.failures = 0;
    return false;
  }
  
  return true;
};

// Function to record Edge Function failure
const recordEdgeFunctionFailure = (error: any) => {
  const now = Date.now();
  EDGE_FUNCTION_CIRCUIT_BREAKER.failures++;
  EDGE_FUNCTION_CIRCUIT_BREAKER.lastFailureTime = now;
  
  if (EDGE_FUNCTION_CIRCUIT_BREAKER.failures >= EDGE_FUNCTION_CIRCUIT_BREAKER.failureThreshold) {
    EDGE_FUNCTION_CIRCUIT_BREAKER.isOpen = true;
    console.warn(`Circuit breaker opened due to ${EDGE_FUNCTION_CIRCUIT_BREAKER.failures} consecutive Edge Function failures. Will retry in ${EDGE_FUNCTION_CIRCUIT_BREAKER.resetTimeout / 1000} seconds.`);
  }
};

// Function to record Edge Function success
const recordEdgeFunctionSuccess = () => {
  EDGE_FUNCTION_CIRCUIT_BREAKER.failures = 0;
  EDGE_FUNCTION_CIRCUIT_BREAKER.isOpen = false;
};

// Function to reset circuit breaker (call when user manually reconnects)
export const resetEdgeFunctionCircuitBreaker = () => {
  EDGE_FUNCTION_CIRCUIT_BREAKER.failures = 0;
  EDGE_FUNCTION_CIRCUIT_BREAKER.isOpen = false;
  EDGE_FUNCTION_CIRCUIT_BREAKER.lastFailureTime = 0;
  console.log('Edge Function circuit breaker manually reset');
};

// Function to get a fresh Google access token from the backend Edge Function
export async function getFreshGoogleAccessToken(serviceHint?: 'gmail' | 'calendar'): Promise<string | null> {
  // Check circuit breaker first
  if (isCircuitBreakerOpen()) {
    console.log('getFreshGoogleAccessToken: Circuit breaker is open, skipping Edge Function call');
    return null;
  }

  // Check rate limiting
  if (!shouldAttemptTokenRefresh(serviceHint)) {
    console.log(`getFreshGoogleAccessToken: Rate limited for ${serviceHint || 'default'}`);
    return null;
  }

  try {
    console.log(`getFreshGoogleAccessToken: Attempting to get fresh token for ${serviceHint || 'general'} service`);

    const invokePayload: { body?: { serviceHint: 'gmail' | 'calendar' } } = {};
    if (serviceHint) {
      invokePayload.body = { serviceHint };
    }

    const { data, error } = await supabase.functions.invoke(
      'get-google-access-token',
      invokePayload
    );

    if (error) {
      console.error(`getFreshGoogleAccessToken: Error invoking Edge Function:`, error);
      
      // Handle 404 specifically - function doesn't exist or isn't deployed
      if (error.context && error.context.status === 404) {
        console.error('getFreshGoogleAccessToken: Edge Function not found (404). Function may not be deployed.');
        recordEdgeFunctionFailure(error);
        return null;
      }
      
      // Record failure for other errors too
      recordEdgeFunctionFailure(error);
      
      // Check if the error indicates the service was specifically disabled by the user
      if (error.context && error.context.status === 403) {
        try {
          let errorResponseData = null;
          if (typeof error.context.json === 'function') {
            errorResponseData = await error.context.json();
          } else if (error.context.data) {
            errorResponseData = error.context.data;
          } else if (error.message && typeof error.message === 'string' && error.message.startsWith('{')) {
            try { errorResponseData = JSON.parse(error.message); } catch (e) { }
          }

          if (errorResponseData && errorResponseData.serviceDisabled) {
            console.log(`getFreshGoogleAccessToken: Service ${errorResponseData.service || serviceHint} is explicitly disabled by user setting.`);
            return null; // Service is disabled, so no token
          }
        } catch (e) {
          console.error('getFreshGoogleAccessToken: Could not parse error data from 403:', e);
        }
      }
      
      // Only show reconnect toast for non-404 errors and when circuit breaker is not open
      if (!isCircuitBreakerOpen() && (!error.context || error.context.status !== 404)) {
        showGoogleReconnectToast();
      }
      return null;
    }

    if (!data || !data.accessToken) {
      console.error('getFreshGoogleAccessToken: Edge function returned no data or no access token.');
      showGoogleReconnectToast();
      return null;
    }

    console.log("Successfully fetched new Google access token from Edge Function.");
    // Record success and reset rate limit
    recordEdgeFunctionSuccess();
    resetTokenRefreshRateLimit(serviceHint);
    return data.accessToken;

  } catch (e: any) {
    console.error("getFreshGoogleAccessToken: Unhandled exception:", e.message, e);
    recordEdgeFunctionFailure(e);
    
    // Only show reconnect toast for non-network errors and when circuit breaker is not open
    if (!isCircuitBreakerOpen() && !e.message?.includes('404') && !e.message?.includes('fetch')) {
      showGoogleReconnectToast();
    }
    return null;
  }
}

// Function to initiate Google OAuth flow with specified scopes
export async function connectGoogleAccount(scopesToRequest: string[]) {
  // Use dynamic origin with path that matches Google Cloud Console configuration
  const redirectUri = `${window.location.origin}/auth/callback`;

  console.log("Starting Google OAuth flow with:");
  console.log("- Client ID:", GOOGLE_CLIENT_ID);
  console.log("- Redirect URI:", redirectUri);
  console.log("- Requested scopes:", scopesToRequest.join(" "));

  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: redirectUri,
      scopes: scopesToRequest.join(" "),
      queryParams: {
        access_type: "offline",
        prompt: "consent",
        client_id: GOOGLE_CLIENT_ID,
        redirect_uri: redirectUri,
      },
    },
  });
}

// Direct fetch with error tracking - used for diagnosing API issues
async function safeFetch(url: string, options: RequestInit) {
  try {
    console.log(`Fetching ${url}...`);
    const response = await fetch(url, options);
    const text = await response.text();

    if (!response.ok) {
      console.error(`API error (${response.status}): ${text}`);
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    try {
      return JSON.parse(text);
    } catch (e) {
      console.error("Failed to parse response as JSON:", text);
      throw new Error("Invalid JSON response");
    }
  } catch (error) {
    console.error("Network error:", error);
    throw error;
  }
}

const GMAIL_RETRY_CONFIG = {
  maxAttempts: 5,
  initialDelay: 1000,
  maxDelay: 16000,
  backoffFactor: 2,
};

// Function to check if token is valid
export const validateToken = async (token: string): Promise<boolean> => {
  try {
    if (!token || typeof token !== 'string' || token.trim() === '') {
      console.error("Invalid token format: token is empty or not a string");
      return false;
    }

    console.log("Validating token...", token.substring(0, 10) + "...");
    console.log("Token length:", token.length);

    try {
      console.log("Making token validation request to Google API...");
      const response = await fetchWithRetry(
        `https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${token}`,
        {},
        GMAIL_RETRY_CONFIG
      );

      // Get the response data for more detailed logging
      const responseData = await response.clone().json().catch(() => null);
      console.log("Token validation response:", {
        status: response.status,
        ok: response.ok,
        data: responseData
      });

      if (!response.ok) {
        console.log(`Token validation failed with status: ${response.status}`);
        // Token is invalid, trigger the event to show reconnect UI
        showGoogleReconnectToast();
        return false;
      }

      console.log("Token validation successful");
      return true;
    } catch (fetchError) {
      console.error("Error during token validation fetch:", fetchError);
      showGoogleReconnectToast();
      return false;
    }
  } catch (error) {
    console.error("Unexpected error validating token:", error);
    // Clean up on error
    showGoogleReconnectToast();
    return false;
  }
};

// Function to fetch unread emails - now with better error handling
export async function fetchUnreadEmails(): Promise<Email[] | null> {
  try {
    const token = await getFreshGoogleAccessToken('gmail'); // Pass 'gmail' hint
    if (!token) {
      console.error("No token available to fetchUnreadEmails (or Gmail service disabled)");
      return null;
    }

    console.log(
      "Starting email fetch with token:",
      token.substring(0, 10) + "..."
    );

    // First validate the token
    const isValid = await validateToken(token);
    if (!isValid) {
      console.error("Token validation failed, cannot fetch emails");
      throw new Error("Invalid or expired token");
    }

    // Diagnostic: Check if APIs are enabled
    console.log("Running API enablement diagnostic check before fetching emails...");
    const apiStatus = await checkGoogleApisEnabled();
    if (!apiStatus.gmail) {
      console.error("DIAGNOSTIC: Gmail API is not enabled or accessible");
      console.error("Please go to Google Cloud Console and ensure Gmail API is enabled");
      console.error("https://console.cloud.google.com/apis/library/gmail.googleapis.com");
    }

    // Get list of unread messages with better error handling and explicit URL
    console.log("Fetching unread message list from Gmail API...");

    // Direct fetch with detailed logging to diagnose the issue
    const messageListResponse = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is:unread&maxResults=100",
      {
        method: "GET",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json",
          "Content-Type": "application/json"
        }
      }
    );

    // Log detailed response for debugging
    console.log('Gmail API Response:', {
      status: messageListResponse.status,
      statusText: messageListResponse.statusText,
      headers: Object.fromEntries([...messageListResponse.headers.entries()])
    });

    // More detailed error logging for debugging
    if (!messageListResponse.ok) {
      const errorText = await messageListResponse.text();
      console.error(`Gmail API error (${messageListResponse.status}):`, errorText);

      try {
        // Try to parse error JSON for more details
        const errorJson = JSON.parse(errorText);
        console.error("Detailed error information:", {
          error: errorJson.error,
          errorDescription: errorJson.error_description,
          message: errorJson.message,
          reason: errorJson.error?.errors?.[0]?.reason,
          domain: errorJson.error?.errors?.[0]?.domain,
          extendedHelp: errorJson.error?.errors?.[0]?.extendedHelp
        });
      } catch (e) {
        console.error("Error response is not JSON:", errorText);
      }

      // Check for specific errors
      if (messageListResponse.status === 403) {
        console.error("Access forbidden (403). Possible causes:");
        console.error("1. Gmail API is not enabled in Google Cloud Console");
        console.error("2. Insufficient scopes granted during authorization");
        console.error("3. App is not verified by Google or user is not added as a test user");
        console.error("4. Rate limiting or quota issues");
        throw new Error("Gmail API access denied. Ensure the API is enabled and has proper permissions.");
      }

      throw new Error(`Failed to fetch emails: ${messageListResponse.status} ${messageListResponse.statusText}`);
    }

    const messageList = await messageListResponse.json();
    console.log("Message list response:", messageList);

    if (!messageList || !messageList.messages || !Array.isArray(messageList.messages) || messageList.messages.length === 0) {
      console.log("No unread messages found or invalid response format");
      return [];
    }

    console.log(`Found ${messageList.messages.length} unread messages`);

    // Fetch email details with improved error handling
    console.log("Fetching details for each email...");
    const emailDetails = await Promise.all(
      messageList.messages.map(async (message: { id: string }) => {
        try {
          if (!message || !message.id) {
            console.warn("Skipping invalid message entry:", message);
            return null;
          }

          const detailResponse = await fetch(
            `https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}?format=full`,
            {
              method: "GET",
              headers: {
                "Authorization": `Bearer ${token}`,
                "Accept": "application/json",
                "Content-Type": "application/json"
              }
            }
          );

          if (!detailResponse.ok) {
            const errorText = await detailResponse.text();
            console.error(`Error fetching email details (${detailResponse.status}):`, errorText);
            return null;
          }

          return await detailResponse.json();
        } catch (error) {
          console.error(
            `Error fetching details for message ${message?.id || 'unknown'}:`,
            error
          );
          return null;
        }
      })
    );

    // Filter out null results from errors
    const validEmailDetails = emailDetails.filter((email) => email !== null);
    console.log(`Successfully fetched ${validEmailDetails.length} of ${messageList.messages.length} emails`);

    if (validEmailDetails.length === 0) {
      console.log("No valid email details retrieved after filtering");
      return [];
    }

    // Process emails
    console.log(`Processing ${validEmailDetails.length} emails...`);
    const processedEmails = validEmailDetails.map(processEmailData);
    console.log("Email processing complete");

    return processedEmails;
  } catch (error) {
    console.error("Error in fetchUnreadEmails:", error);
    // Clean user data on critical errors
    if (error instanceof Error &&
      (error.message.includes("Invalid or expired token") ||
        error.message.includes("401"))) {
      cleanupGoogleData();
    }

    return null;
  }
}

// Helper function to decode base64 URL-safe strings
function decodeBase64UrlSafe(input: string) {
  // Replace URL-safe characters
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");

  // Decode base64
  try {
    return decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
  } catch (e) {
    // If decoding fails, return original with simple base64 decode
    try {
      return atob(base64);
    } catch (e2) {
      console.error("Failed to decode base64:", input);
      return "[Encoding error]";
    }
  }
}

// Helper function to extract useful data from Gmail API response
function processEmailData(email: any) {
  try {
    if (!email || !email.payload || !email.payload.headers) {
      console.error("Invalid email data:", email);
      return {
        id: email?.id || "unknown",
        threadId: email?.threadId || "unknown",
        subject: "Error processing email",
        from: "Unknown Sender",
        date: new Date().toISOString(),
        snippet: email?.snippet || "Could not process email data",
        body: "Error: Malformed email data",
        unread: true,
      };
    }

    // Extract headers
    const headers = email.payload.headers;
    const subject =
      headers.find((h: any) => h.name.toLowerCase() === "subject")?.value ||
      "No Subject";
    const from =
      headers.find((h: any) => h.name.toLowerCase() === "from")?.value ||
      "Unknown Sender";
    const date =
      headers.find((h: any) => h.name.toLowerCase() === "date")?.value || "";

    // Extract body content
    let snippet = email.snippet || "";
    let body = "";

    // Try to get body content from payload
    if (email.payload.body && email.payload.body.data) {
      body = decodeBase64UrlSafe(email.payload.body.data);
    } else if (email.payload.parts) {
      // Look for text/plain or text/html parts
      const textPart = email.payload.parts.find(
        (part: any) =>
          part.mimeType === "text/plain" || part.mimeType === "text/html"
      );

      if (textPart && textPart.body && textPart.body.data) {
        body = decodeBase64UrlSafe(textPart.body.data);
      }
    }

    return {
      id: email.id,
      threadId: email.threadId,
      subject,
      from,
      date,
      snippet,
      body,
      unread: email.labelIds?.includes("UNREAD") || true,
    };
  } catch (error) {
    console.error("Error processing email:", error);
    return {
      id: email?.id || "error",
      threadId: email?.threadId || "error",
      subject: "Error processing email",
      from: "Unknown Sender",
      date: new Date().toISOString(),
      snippet: "An error occurred while processing this email",
      body: "",
      unread: true,
    };
  }
}

// Function to store Google token information
export async function storeGoogleTokenForUser(
  userId: string,
  accessToken: string,
  refreshToken: string | null,
  expiresIn: number | null,
  newScopesArray: string[] | null,
  googleUserEmail?: string
) {
  console.log(
    "[storeGoogleTokenForUser] Storing token for user:",
    userId,
    "Email:",
    googleUserEmail,
    "New Scopes Array from OAuth flow:",
    newScopesArray
  );

  let expires_at_iso: string | null = null;
  if (expiresIn) {
    const expires_at = new Date();
    expires_at.setSeconds(expires_at.getSeconds() + expiresIn);
    expires_at_iso = expires_at.toISOString();
    console.log(
      `[storeGoogleTokenForUser] Token expires in ${expiresIn} seconds, at ${expires_at_iso}`
    );
  } else {
    console.warn(
      "[storeGoogleTokenForUser] expiresIn is null, token expiry not set."
    );
  }

  const { data: existingTokenData, error: fetchError } = await supabase
    .from('user_google_tokens')
    .select('scopes, refresh_token, access_token')
    .eq('user_id', userId)
    .single();

  if (fetchError && fetchError.code !== 'PGRST116') {
    console.error('[storeGoogleTokenForUser] Error fetching existing token:', fetchError);
    throw new Error(`Failed to fetch existing token data: ${fetchError.message}`);
  }

  console.log("[storeGoogleTokenForUser] Existing token data from DB:", existingTokenData ? {
    scopes: existingTokenData.scopes,
    has_refresh_token: !!existingTokenData.refresh_token,
  } : "No existing token data");
  console.log("[storeGoogleTokenForUser] Refresh token received from current OAuth flow:", refreshToken ? "Exists" : "null/undefined");

  const existingScopes = existingTokenData?.scopes ? existingTokenData.scopes.split(' ') : [];

  let combinedScopesSet = new Set<string>(existingScopes);
  if (newScopesArray && newScopesArray.length > 0) {
    newScopesArray.forEach(scope => combinedScopesSet.add(scope));
  }

  if (combinedScopesSet.size === 0) {
    console.warn("[storeGoogleTokenForUser] No existing or new scopes found. Defaulting to PROFILE_SCOPES.");
    PROFILE_SCOPES.forEach(scope => combinedScopesSet.add(scope));
  }

  const finalScopesArray = Array.from(combinedScopesSet);
  const finalScopesString = finalScopesArray.join(' ');

  console.log("[storeGoogleTokenForUser] Existing scopes:", existingScopes.join(' '));
  console.log("[storeGoogleTokenForUser] New scopes from OAuth:", newScopesArray?.join(','));
  console.log("[storeGoogleTokenForUser] Final merged scopes string (space-delimited):", finalScopesString);

  const tokenData: {
    user_id: string;
    email?: string;
    access_token: string;
    refresh_token?: string | null;
    expires_at?: string | null;
    scopes?: string;
    last_refreshed_at: string;
    is_gmail_enabled?: boolean;
    is_calendar_enabled?: boolean;
  } = {
    user_id: userId,
    access_token: accessToken,
    last_refreshed_at: new Date().toISOString(),
  };

  if (googleUserEmail) {
    tokenData.email = googleUserEmail;
  }
  const oldRefreshToken = existingTokenData?.refresh_token;
  tokenData.refresh_token = refreshToken || oldRefreshToken || null;

  console.log("[storeGoogleTokenForUser] Decision on refresh token:");
  console.log("  - Incoming from OAuth (newRefreshToken):", refreshToken ? "Exists" : "null/undefined");
  console.log("  - Existing in DB (oldRefreshToken):", oldRefreshToken ? "Exists" : "null/undefined");
  console.log("  - Final refresh token to be stored:", tokenData.refresh_token ? "Exists" : "null/undefined");

  if (expires_at_iso) {
    tokenData.expires_at = expires_at_iso;
  }

  tokenData.scopes = finalScopesString;

  if (finalScopesString) {
    tokenData.is_gmail_enabled = finalScopesArray.some(s => s.includes('gmail'));
    tokenData.is_calendar_enabled = finalScopesArray.some(s => s.includes('calendar'));
  } else {
    tokenData.is_gmail_enabled = false;
    tokenData.is_calendar_enabled = false;
  }

  console.log("[storeGoogleTokenForUser] Final tokenData to upsert:", tokenData);

  const { error: upsertError } = await supabase
    .from('user_google_tokens')
    .upsert(tokenData, { onConflict: 'user_id' });

  if (upsertError) {
    console.error('[storeGoogleTokenForUser] Error upserting token:', upsertError);
    throw new Error(`Failed to store Google token: ${upsertError.message}`);
  }

  console.log(`[storeGoogleTokenForUser] Token for user ${userId} (Email: ${googleUserEmail || 'N/A'}) successfully stored/updated. Gmail enabled: ${tokenData.is_gmail_enabled}, Calendar enabled: ${tokenData.is_calendar_enabled}`);

  if (newScopesArray) {
    if (newScopesArray.some(s => s.includes('gmail'))) {
      console.log("[storeGoogleTokenForUser] Dispatching gmailTokenUpdate event.");
      window.dispatchEvent(new CustomEvent('gmailTokenUpdate'));
    }
    if (newScopesArray.some(s => s.includes('calendar'))) {
      console.log("[storeGoogleTokenForUser] Dispatching calendarTokenUpdate event.");
      window.dispatchEvent(new CustomEvent('calendarTokenUpdate'));
    }
  }
}

// Function to retrieve and refresh Google token if necessary
// This function logic is now primarily on the backend Edge Function.
// Kept for reference or if direct backend-to-backend refresh is ever needed from client lib.
export const tryRefreshGoogleToken = async (
  userId: string
): Promise<string | null> => {
  try {
    console.warn("tryRefreshGoogleToken called on client-side. This logic is primarily on the backend now.");
    console.log(`Attempting to refresh Google token for user ${userId} (via client-side stub)`);
    const { data: tokenData, error: fetchError } = await supabase
      .from("user_google_tokens")
      .select("refresh_token, email")
      .eq("user_id", userId)
      .single();

    if (fetchError || !tokenData || !tokenData.refresh_token) {
      console.error(
        `No refresh token found for user ${userId} or error fetching (client-side stub):`,
        fetchError
      );
      showGoogleReconnectToast();
      return null;
    }

    const newAccessToken = await refreshGoogleToken(tokenData.refresh_token);

    if (newAccessToken) {
      await supabase
        .from("user_google_tokens")
        .update({
          access_token: newAccessToken,
          last_refreshed_at: new Date(),
        })
        .eq("user_id", userId);

      console.log(`Successfully refreshed Google token for user ${userId} (client-side stub)`);
      return newAccessToken;
    }

    console.error(`Failed to refresh Google token for user ${userId} (client-side stub)`);
    showGoogleReconnectToast();
    return null;
  } catch (error) {
    console.error(`Error in tryRefreshGoogleToken for user ${userId}:`, error);
    showGoogleReconnectToast();
    return null;
  }
};

// Direct Google OAuth implementation - doesn't rely on Supabase
export async function directGoogleAuth(scopesToRequest: string[]) {
  // Use dynamic origin with path that matches Google Cloud Console configuration
  const redirectUri = `${window.location.origin}/auth/callback`;

  console.log("Starting DIRECT Google OAuth flow");
  console.log("Client ID:", GOOGLE_CLIENT_ID);
  console.log("Using redirect URI:", redirectUri);
  console.log("Requested scopes:", scopesToRequest.join(" "));

  const state = Math.random().toString(36).substring(2);

  // Store the state in localStorage to verify upon return
  localStorage.setItem("gummybook_oauth_state", state);
  localStorage.setItem("gummybook_current_redirect", redirectUri);

  // Save current session data to ensure we don't lose it during the flow
  try {
    const { data } = await supabase.auth.getSession();
    if (data?.session) {
      localStorage.setItem("gummybook_session_before_oauth", "true");
    }
  } catch (e) {
    console.error("Error saving session state:", e);
  }

  // Create the authorization URL
  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.append("client_id", GOOGLE_CLIENT_ID);
  authUrl.searchParams.append("redirect_uri", redirectUri);
  authUrl.searchParams.append("response_type", "token");
  authUrl.searchParams.append("scope", scopesToRequest.join(" "));
  authUrl.searchParams.append("state", state);
  authUrl.searchParams.append("prompt", "consent");

  // Redirect to Google's OAuth page
  window.location.href = authUrl.toString();

  // Return a promise that will never resolve since we're redirecting
  return new Promise(() => { });
}

interface FetchCalendarEventsOptions {
  timeRange: number;
  filterStatus: CalendarStatusFilter;
  maxResults: number;
}

export const fetchCalendarEvents = async (
  options: {
    timeRange?: number;
    filterStatus?: CalendarStatusFilter;
    maxResults?: number;
  } = {}
): Promise<CalendarEvent[]> => {
  const token = await getFreshGoogleAccessToken('calendar'); // Pass 'calendar' hint
  if (!token) {
    console.error("No token available for fetchCalendarEvents (or Calendar service disabled)");
    return [];
  }

  try {
    // First validate the token
    const isValid = await validateToken(token);
    if (!isValid) {
      console.error("Token validation failed, cannot fetch calendar events");
      // validateToken calls showGoogleReconnectToast, which dispatches google_token_invalid
      throw new Error("Invalid or expired token for calendar");
    }

    // Diagnostic: Check if Calendar API is enabled
    console.log("Running API enablement diagnostic check before fetching calendar events...");
    const apiStatus = await checkGoogleApisEnabled();
    if (!apiStatus.calendar) {
      console.error("DIAGNOSTIC: Calendar API is not enabled or accessible");
      console.error("Please go to Google Cloud Console and ensure Calendar API is enabled");
      console.error("https://console.cloud.google.com/apis/library/calendar-json.googleapis.com");
    }

    const { timeRange = 30, filterStatus = "all", maxResults = 100 } = options;

    // Calculate time range
    const timeMin = new Date();
    const timeMax = new Date();
    timeMax.setDate(timeMax.getDate() + timeRange);

    const queryParams = new URLSearchParams({
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      maxResults: maxResults.toString(),
      singleEvents: "true",
      orderBy: "startTime",
    });

    console.log(`Fetching calendar events with parameters:`, {
      timeMin: timeMin.toISOString(),
      timeMax: timeMax.toISOString(),
      maxResults
    });
    console.log(`Calendar API URL: https://www.googleapis.com/calendar/v3/calendars/primary/events?${queryParams}`);

    // Use try-catch for the API call specifically
    try {
      const response = await fetchWithRetry(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?${queryParams}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        },
        GMAIL_RETRY_CONFIG
      );

      // Log details about the response
      console.log(`Calendar API response status: ${response.status}`);

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`Calendar API error (${response.status}):`, errorText);

        try {
          // Try to parse error JSON for more details
          const errorJson = JSON.parse(errorText);
          console.error("Detailed Calendar API error:", {
            error: errorJson.error,
            errorDescription: errorJson.error_description,
            message: errorJson.message,
            reason: errorJson.error?.errors?.[0]?.reason,
            domain: errorJson.error?.errors?.[0]?.domain
          });
        } catch (e) {
          console.error("Calendar error response is not JSON:", errorText);
        }

        if (response.status === 403) {
          console.error("Calendar API access forbidden (403). Possible causes:");
          console.error("1. Calendar API is not enabled in Google Cloud Console");
          console.error("2. Insufficient calendar scopes granted during authorization");
          console.error("3. App is not verified by Google or user is not added as a test user");
          throw new Error("Calendar API access denied. Ensure the API is enabled in Google Cloud Console.");
        }

        throw new Error(`Failed to fetch calendar events: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      // If there are no items, return an empty array
      if (!data.items || !Array.isArray(data.items)) {
        console.log("No calendar events found or invalid response format");
        return [];
      }

      console.log(`Successfully fetched ${data.items.length} calendar events`);

      return data.items.map((item: any) => ({
        id: item.id,
        summary: item.summary || "Untitled Event",
        description: item.description || "",
        start: item.start,
        end: item.end,
        location: item.location || "",
        attendees: item.attendees || [],
        status: item.status,
        htmlLink: item.htmlLink,
        organizer: item.organizer,
        recurrence: item.recurrence || [],
        reminders: item.reminders || { useDefault: true, overrides: [] },
        visibility: item.visibility,
        iCalUID: item.iCalUID,
        eventType: item.eventType,
        created: item.created,
        updated: item.updated,
        colorId: item.colorId,
        locked: item.locked || false,
        privateCopy: item.privateCopy || false,
        source: item.source || {},
        attachments: item.attachments || [],
        guestsCanSeeOtherGuests: item.guestsCanSeeOtherGuests || false,
        guestsCanModify: item.guestsCanModify || false,
        guestsCanInviteOthers: item.guestsCanInviteOthers || false,
      }));
    } catch (apiError) {
      // Check if it's an authentication error
      if (apiError instanceof Error) {
        console.error("Calendar API call failed with error:", apiError.message);

        if (apiError.message.includes("401")) {
          console.error("Authentication error (401) fetching calendar events. getFreshGoogleAccessToken should handle this.");
          // Let getFreshGoogleAccessToken/validateToken handle the showGoogleReconnectToast and event dispatch.
          // cleanupGoogleData(); // DO NOT CALL THIS HERE DIRECTLY. 
          throw new Error("Calendar authentication failed. Please reconnect your account.");
        }
      }
      throw apiError;
    }
  } catch (error) {
    console.error("Error fetching calendar events:", error);
    if (error instanceof RateLimitError) {
      console.warn(`Rate limit hit. Retry after ${error.retryAfter} seconds`);
    }
    throw error;
  }
};

export const refreshGoogleToken = async (
  refreshToken: string
): Promise<string | null> => {
  try {
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID || "",
        client_secret: process.env.REACT_APP_GOOGLE_CLIENT_SECRET || "",
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return data.access_token;
  } catch (error) {
    console.error("Error refreshing Google token:", error);
    return null;
  }
};

export const revokeGoogleAccess = async (/* token: string */): Promise<boolean> => {
  console.log("[revokeGoogleAccess] Starting process...");
  // const token = await getFreshGoogleAccessToken(); // We might not even need an access token if backend handles it
  // if (!token) {
  //   console.error("[revokeGoogleAccess] No access token available to attempt Google revocation.");
  //   // Proceed to local cleanup anyway, as user intent is to disconnect.
  // }

  try {
    // TODO: Implement Step 1: Call a new Supabase Edge Function to:
    //    a) Tell Google to revoke the refresh token (this requires client_id, client_secret, and the refresh_token itself).
    //    b) Delete the refresh token from the 'user_google_tokens' table in Supabase.
    // Example: await supabase.functions.invoke('revoke-google-token');
    console.warn("[revokeGoogleAccess] Skipping direct Google token revocation and DB deletion for now. This needs to be an Edge Function call.");

    // The old client-side fetch to Google's revoke endpoint is removed due to client_secret exposure.
    // const response = await fetch("https://oauth2.googleapis.com/revoke", { ... });
    // if (!response.ok) console.warn("[revokeGoogleAccess] Google token revocation API call failed or was skipped.");

    // Step 2: Always clean up local state regardless of backend success.
    console.log("[revokeGoogleAccess] Proceeding to cleanupGoogleData.");
    cleanupGoogleData(); // This dispatches 'google_token_invalid' event

    return true; // For now, assume client-side cleanup is "success"
  } catch (error) {
    console.error("[revokeGoogleAccess] Error during the revocation process:", error);
    // Still clean up local data even if revoke initiation fails
    console.log("[revokeGoogleAccess] Error occurred, but still proceeding to cleanupGoogleData.");
    cleanupGoogleData();
    return false;
  }
};

const cleanupGoogleData = () => {
  console.warn("[cleanupGoogleData DIAGNOSTIC] Cleaning up limited Google data.");
  // localStorage.removeItem("gummybook_google_token"); // We don't primarily rely on this from LS anymore
  localStorage.removeItem("gummybook_oauth_state"); // Specific to OAuth flow initiation

  // For now, let's NOT remove gummybook_google_email and gummybook_google_user_id
  // to see if they are somehow linked to the main session logout.
  // localStorage.removeItem("gummybook_google_email");
  // localStorage.removeItem("gummybook_google_user_id");

  console.log("[cleanupGoogleData DIAGNOSTIC] Dispatching google_token_invalid event.");
  window.dispatchEvent(new CustomEvent('google_token_invalid'));
};

export const createCalendarEvent = async (
  // token: string, // Token will be fetched internally
  eventData: Omit<CalendarEvent, "id">
): Promise<CalendarEvent> => {
  const token = await getFreshGoogleAccessToken('calendar');
  if (!token) {
    console.error("[createCalendarEvent] No token available (or Calendar service disabled).");
    throw new Error("Google Calendar not connected or service disabled. Cannot create event.");
  }

  try {
    // Validate event data (example, can be more comprehensive)
    if (!eventData.summary?.trim()) {
      console.warn("[createCalendarEvent] Event summary is empty.");
      // Decide if this should throw an error or proceed
    }
    if (!eventData.start?.dateTime && !eventData.start?.date) {
      throw new Error("Invalid event start date/time.");
    }
    if (!eventData.end?.dateTime && !eventData.end?.date) {
      throw new Error("Invalid event end date/time.");
    }

    console.log("[createCalendarEvent] Attempting to create event with token:", token.substring(0, 10) + "...", "Event Data:", eventData);

    const response = await fetchWithRetry(
      "https://www.googleapis.com/calendar/v3/calendars/primary/events",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventData),
      },
      GMAIL_RETRY_CONFIG
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[createCalendarEvent] API error (${response.status}): ${errorText}`);
      // Attempt to parse for more details
      try {
        const errorJson = JSON.parse(errorText);
        console.error("[createCalendarEvent] Detailed API error:", errorJson.error);
        if (errorJson.error?.message) {
          throw new Error(`Failed to create calendar event: ${errorJson.error.message} (Status: ${response.status})`);
        }
      } catch (e) { /* Ignore if not JSON */ }
      throw new Error(`Failed to create calendar event: ${response.status} ${response.statusText}`);
    }

    const createdEvent = await response.json();
    console.log("[createCalendarEvent] Successfully created event:", createdEvent);
    return createdEvent;
  } catch (error) {
    console.error("Error creating calendar event:", error);
    if (error instanceof RateLimitError) {
      console.warn(`[createCalendarEvent] Rate limit hit. Retry after ${error.retryAfter} seconds`);
    }
    // Re-throw the error so the caller can handle it, possibly showing UI feedback
    throw error;
  }
};

export const updateCalendarEvent = async (
  // token: string, // Token will be fetched internally
  eventId: string,
  eventData: Omit<CalendarEvent, "id">
): Promise<CalendarEvent> => {
  const token = await getFreshGoogleAccessToken('calendar');
  if (!token) {
    console.error("[updateCalendarEvent] No token available (or Calendar service disabled).");
    throw new Error("Google Calendar not connected or service disabled. Cannot update event.");
  }
  if (!eventId) {
    console.error("[updateCalendarEvent] Event ID is required for update.");
    throw new Error("Event ID is required to update an event.");
  }

  try {
    // Add similar validation for eventData as in createCalendarEvent if necessary
    console.log("[updateCalendarEvent] Attempting to update event:", eventId, "with token:", token.substring(0, 10) + "...", "Event Data:", eventData);

    const response = await fetchWithRetry(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(eventData),
      },
      GMAIL_RETRY_CONFIG
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`[updateCalendarEvent] API error (${response.status}): ${errorText}`);
      try {
        const errorJson = JSON.parse(errorText);
        console.error("[updateCalendarEvent] Detailed API error:", errorJson.error);
        if (errorJson.error?.message) {
          throw new Error(`Failed to update calendar event: ${errorJson.error.message} (Status: ${response.status})`);
        }
      } catch (e) { /* Ignore if not JSON */ }
      throw new Error(`Failed to update calendar event: ${response.status} ${response.statusText}`);
    }

    const updatedEvent = await response.json();
    console.log("[updateCalendarEvent] Successfully updated event:", updatedEvent);
    return updatedEvent;
  } catch (error) {
    console.error("Error updating calendar event:", error);
    if (error instanceof RateLimitError) {
      console.warn(`[updateCalendarEvent] Rate limit hit. Retry after ${error.retryAfter} seconds`);
    }
    throw error;
  }
};

export const deleteCalendarEvent = async (
  // token: string, // Token will be fetched internally
  eventId: string
): Promise<void> => {
  const token = await getFreshGoogleAccessToken('calendar');
  if (!token) {
    console.error("[deleteCalendarEvent] No token available (or Calendar service disabled).");
    throw new Error("Google Calendar not connected or service disabled. Cannot delete event.");
  }
  if (!eventId) {
    console.error("[deleteCalendarEvent] Event ID is required for deletion.");
    throw new Error("Event ID is required to delete an event.");
  }

  try {
    console.log("[deleteCalendarEvent] Attempting to delete event:", eventId, "with token:", token.substring(0, 10) + "...");
    const response = await fetchWithRetry(
      `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      GMAIL_RETRY_CONFIG
    );

    // DELETE usually returns 204 No Content on success
    if (!response.ok && response.status !== 204) {
      const errorText = await response.text();
      console.error(`[deleteCalendarEvent] API error (${response.status}): ${errorText}`);
      try {
        const errorJson = JSON.parse(errorText);
        console.error("[deleteCalendarEvent] Detailed API error:", errorJson.error);
        if (errorJson.error?.message) {
          throw new Error(`Failed to delete calendar event: ${errorJson.error.message} (Status: ${response.status})`);
        }
      } catch (e) { /* Ignore if not JSON */ }
      throw new Error(`Failed to delete calendar event: ${response.status} ${response.statusText}`);
    }
    console.log("[deleteCalendarEvent] Successfully deleted event (or request accepted):", eventId, "Status:", response.status);
  } catch (error) {
    console.error("Error deleting calendar event:", error);
    if (error instanceof RateLimitError) {
      console.warn(`[deleteCalendarEvent] Rate limit hit. Retry after ${error.retryAfter} seconds`);
    }
    throw error;
  }
};

interface EmailSearchResult {
  id: string;
  threadId: string;
}

interface EmailDetails {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  payload: {
    headers: {
      subject: string;
      from: string;
      date: string;
      to: string;
      cc: string;
    };
    body: {
      text: string;
      html: string;
    };
  };
}

export const handleGoogleError = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return "An unknown error occurred";
};

export const searchEmails = async (
  query: string
): Promise<EmailSearchResult[]> => {
  const token = await getFreshGoogleAccessToken();
  if (!token) {
    console.error("No token available for searchEmails");
    return [];
  }
  try {
    const response = await fetch(
      `https://www.googleapis.com/gmail/v1/users/me/messages?q=${encodeURIComponent(
        query
      )}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to search emails");
    }

    const data = await response.json();
    return data.messages || [];
  } catch (error) {
    console.error("Error searching emails:", handleGoogleError(error));
    return [];
  }
};

export const getEmailDetails = async (
  messageId: string
): Promise<EmailDetails | null> => {
  const token = await getFreshGoogleAccessToken();
  if (!token) {
    console.error("No token available for getEmailDetails");
    return null;
  }
  try {
    const response = await fetch(
      `https://www.googleapis.com/gmail/v1/users/me/messages/${messageId}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Failed to get email details");
    }

    const data = await response.json();
    const headers = data.payload.headers;
    const subject =
      headers.find((h: { name: string }) => h.name === "Subject")?.value || "";
    const from =
      headers.find((h: { name: string }) => h.name === "From")?.value || "";
    const date =
      headers.find((h: { name: string }) => h.name === "Date")?.value || "";
    const to =
      headers.find((h: { name: string }) => h.name === "To")?.value || "";
    const cc =
      headers.find((h: { name: string }) => h.name === "Cc")?.value || "";

    const parts = data.payload.parts || [];
    const textPart = parts.find(
      (p: { mimeType: string }) => p.mimeType === "text/plain"
    );
    const htmlPart = parts.find(
      (p: { mimeType: string }) => p.mimeType === "text/html"
    );

    return {
      id: data.id,
      threadId: data.threadId,
      labelIds: data.labelIds,
      snippet: data.snippet || "",
      payload: {
        headers: {
          subject,
          from,
          date,
          to,
          cc,
        },
        body: {
          text: textPart?.body?.data || "",
          html: htmlPart?.body?.data || "",
        },
      },
    };
  } catch (error) {
    console.error("Error getting email details:", handleGoogleError(error));
    return null;
  }
};

// Add a function to handle UI-related toast for reconnecting to Google
export const showGoogleReconnectToast = () => {
  // Dispatch event to notify components to show reconnect UI
  window.dispatchEvent(new CustomEvent('google_token_invalid'));
  return false;
};

// Function to mark emails as read using Google API
export const markEmailsAsReadAPI = async (token: string, emailIds: string[]): Promise<boolean> => {
  if (!emailIds || emailIds.length === 0) {
    console.log("[markEmailsAsReadAPI] No email IDs provided to mark as read.");
    return true; // No action needed, consider success
  }

  console.log(`[markEmailsAsReadAPI] Attempting to mark ${emailIds.length} emails as read.`);

  try {
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/batchModify`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ids: emailIds,
          removeLabelIds: ["UNREAD"],
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `[markEmailsAsReadAPI] Gmail API error (${response.status}): ${errorText}`
      );
      // Optionally, parse errorText if it's JSON for more details
      try {
        const errorJson = JSON.parse(errorText);
        console.error("[markEmailsAsReadAPI] Detailed error info:", errorJson.error);
      } catch (e) {
        // Not a JSON error response
      }
      if (response.status === 401 || response.status === 403) {
        showGoogleReconnectToast(); // Token might be invalid or insufficient permissions
      }
      return false;
    }

    // batchModify returns 204 No Content on success
    console.log("[markEmailsAsReadAPI] Successfully marked emails as read (Status: 204 No Content expected).");
    return true;
  } catch (error) {
    console.error("[markEmailsAsReadAPI] Unexpected error marking emails as read:", error);
    return false;
  }
};

// Add diagnostic function to check API enablement
export const checkGoogleApisEnabled = async () => {
  // const token = await getFreshGoogleAccessToken(); // Old way
  // if (!token) {
  //   console.error("No token available for checkGoogleApisEnabled");
  //   return { gmail: false, calendar: false };
  // }

  console.log("Checking if Gmail and Calendar APIs are enabled...");
  const results = { gmail: false, calendar: false };

  try {
    // Check Gmail API
    console.log("Testing Gmail API connection...");
    const gmailToken = await getFreshGoogleAccessToken('gmail');
    if (gmailToken) {
      const gmailResponse = await fetch(
        "https://gmail.googleapis.com/gmail/v1/users/me/profile",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${gmailToken}`,
            Accept: "application/json"
          }
        }
      );
      results.gmail = gmailResponse.ok;
      if (!gmailResponse.ok) {
        const errorText = await gmailResponse.text();
        console.error("Gmail API test error:", errorText);
      }
    } else {
      console.log("No Gmail token available for API enablement check (or service disabled).");
      results.gmail = false; // Explicitly false if no token
    }
    console.log(`Gmail API is ${results.gmail ? "enabled" : "disabled"} (based on test call)`);

    // Check Calendar API
    console.log("Testing Calendar API connection...");
    const calendarToken = await getFreshGoogleAccessToken('calendar');
    if (calendarToken) {
      const calendarResponse = await fetch(
        "https://www.googleapis.com/calendar/v3/users/me/calendarList",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${calendarToken}`,
            Accept: "application/json"
          }
        }
      );
      results.calendar = calendarResponse.ok;
      if (!calendarResponse.ok) {
        const errorText = await calendarResponse.text();
        console.error("Calendar API test error:", errorText);
      }
    } else {
      console.log("No Calendar token available for API enablement check (or service disabled).");
      results.calendar = false; // Explicitly false if no token
    }
    console.log(`Calendar API is ${results.calendar ? "enabled" : "disabled"} (based on test call)`);

    // Output a summary of the test results
    console.log("API Enablement Test Results:", results);

    return results;
  } catch (error) {
    console.error("Error checking Google API enablement:", error);
    return { gmail: false, calendar: false }; // Ensure a consistent return on error
  }
};

// Function to set the enabled status of a Google service (Gmail/Calendar) for the user
export async function setGoogleServiceEnabledStatus(
  service: 'gmail' | 'calendar',
  enabled: boolean
): Promise<{ success: boolean; error?: string }> {
  console.log(`setGoogleServiceEnabledStatus: Setting ${service} to ${enabled}`);
  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !sessionData.session) {
      console.error('setGoogleServiceEnabledStatus: Error getting Supabase session or no active session:', sessionError?.message);
      return { success: false, error: 'User not authenticated' };
    }

    // Invoke the Supabase Edge Function
    const { data, error } = await supabase.functions.invoke('set-google-service-status', {
      body: { service, enabled },
    });

    if (error) {
      console.error(`setGoogleServiceEnabledStatus: Error invoking set-google-service-status Edge Function for ${service}:`, error.message);
      return { success: false, error: error.message || 'Failed to update service status' };
    }

    if (data && data.success) {
      console.log(`setGoogleServiceEnabledStatus: Successfully set ${service} to ${enabled}. Response:`, data);
      return { success: true };
    }

    console.warn(`setGoogleServiceEnabledStatus: Edge function did not return success for ${service}. Response:`, data);
    return { success: false, error: data?.error || 'Unknown error from edge function' };

  } catch (e: any) {
    console.error(`setGoogleServiceEnabledStatus: Unexpected error for ${service}:`, e);
    return { success: false, error: e.message || 'Unexpected error occurred' };
  }
}

// Helper to encode JSON to Base64 string
function jsonToBase64(obj: Record<string, unknown>): string {
  const json = JSON.stringify(obj);
  // btoa is a standard browser function for Base64 encoding
  try {
    return btoa(json);
  } catch (e) {
    console.error("Error in btoa (jsonToBase64):", e);
    // Fallback or rethrow if critical. For simplicity, returning empty or placeholder.
    // This might happen in Node.js environments if not polyfilled.
    // For client-side code, btoa should be available.
    if (typeof Buffer !== 'undefined') { // Node.js fallback (though this is likely client-side)
      return Buffer.from(json).toString('base64');
    }
    return ''; // Should not happen in browser
  }
}

export async function initiateGoogleLink(scopesToRequest: string[]) {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    console.error("initiateGoogleLink: User not logged in or error fetching user.", userError);
    throw new Error("User not authenticated. Please log in first.");
  }

  const originalUserId = user.id;

  // First, try to get a Google email to use as login_hint
  let loginHint = '';
  try {
    // First try getting email from user_google_tokens (for existing connections)
    const { data: tokenData, error: tokenError } = await supabase
      .from('user_google_tokens')
      .select('email')
      .eq('user_id', originalUserId)
      .single();

    if (tokenData && tokenData.email) {
      loginHint = tokenData.email;
      console.log(`[initiateGoogleLink] Found existing Google email to use as login_hint: ${loginHint}`);
    } else {
      // Fall back to user's profile email if no Google token exists yet
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('email')
        .eq('id', originalUserId)
        .single();

      if (profileData && profileData.email) {
        loginHint = profileData.email;
        console.log(`[initiateGoogleLink] Using profile email as login_hint: ${loginHint}`);
      } else {
        console.log('[initiateGoogleLink] No email found in profile or Google tokens for login_hint');
      }
    }
  } catch (e) {
    console.warn('[initiateGoogleLink] Error retrieving email for login_hint:', e);
  }

  // --- BEGIN MODIFICATION: Fetch and combine scopes ---
  let combinedScopes = new Set<string>(scopesToRequest); // Start with the new scopes

  try {
    console.log(`[initiateGoogleLink] Fetching existing scopes for user ${originalUserId}`);
    const { data: existingTokenData, error: fetchTokenError } = await supabase
      .from('user_google_tokens')
      .select('scopes')
      .eq('user_id', originalUserId)
      .single();

    if (fetchTokenError && fetchTokenError.code !== 'PGRST116') { // PGRST116: No rows found, which is fine
      console.warn(`[initiateGoogleLink] Error fetching existing scopes for user ${originalUserId}:`, fetchTokenError.message);
      // Proceeding with just newly requested scopes if fetch fails for other reasons
    } else if (existingTokenData && existingTokenData.scopes) {
      const existingScopesArray = existingTokenData.scopes.split(' ');
      existingScopesArray.forEach((scope: string) => combinedScopes.add(scope.trim()));
      console.log(`[initiateGoogleLink] User ${originalUserId} has existing scopes: ${existingScopesArray.join(' ')}. Combined with new: ${Array.from(combinedScopes).join(' ')}`);
    } else {
      console.log(`[initiateGoogleLink] No existing scopes found for user ${originalUserId} or scopes field is null. Proceeding with: ${scopesToRequest.join(' ')}`);
    }
  } catch (e: any) {
    console.warn(`[initiateGoogleLink] Exception while fetching existing scopes for user ${originalUserId}: ${e.message}. Proceeding with newly requested scopes.`);
  }

  const finalScopesToRequestArray = Array.from(combinedScopes);
  const finalScopesString = finalScopesToRequestArray.join(' ');
  // --- END MODIFICATION ---

  const csrfTokenForLink = Math.random().toString(36).substring(2);

  // Store the current path to redirect back to the same page
  const currentPath = window.location.pathname;
  // Fall back to dashboard if path is missing for some reason
  const finalRedirectPath = currentPath || '/dashboard';

  // Store the current path in localStorage as a backup
  localStorage.setItem('google_auth_return_path', finalRedirectPath);

  console.log(`initiateGoogleLink: Will redirect back to ${finalRedirectPath} after OAuth`);

  // Store only the CSRF token for verification on callback
  localStorage.setItem('google_link_csrf_token', csrfTokenForLink);
  console.log(`initiateGoogleLink: Stored CSRF token for linking ('google_link_csrf_token'): ${csrfTokenForLink}`);

  const requestedScopesString = finalScopesString; // <<< USE COMBINED SCOPES

  const payloadToEncode = {
    oui: originalUserId, // original user id
    cst: csrfTokenForLink, // csrf token
    rurl: finalRedirectPath, // Using just the path, not the full URL with origin
    rqs: requestedScopesString // <<< USE COMBINED SCOPES
  };
  const encodedPayload = jsonToBase64(payloadToEncode);

  // Append the encoded payload to the redirectTo URL for Supabase
  // Supabase will redirect to this URL (including our payload) after its own Google callback handling
  const redirectToWithPayload = `${window.location.origin}/auth/callback?link_payload=${encodeURIComponent(encodedPayload)}`;

  console.log("initiateGoogleLink: Payload being encoded:", payloadToEncode);
  console.log("initiateGoogleLink: Requesting scopes from Google (final combined):", finalScopesString); // <<< USE COMBINED SCOPES

  if (loginHint) {
    console.log("initiateGoogleLink: Using login_hint:", loginHint);
  }

  const queryParams: Record<string, string> = {
    access_type: 'offline',
    prompt: 'consent',  // Keep this to ensure user consent for new scopes
  };

  // Add login_hint if we found an email
  if (loginHint) {
    queryParams.login_hint = loginHint;
  }

  const { error: oauthError } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      scopes: finalScopesString, // <<< USE COMBINED SCOPES
      redirectTo: redirectToWithPayload, // This URL now contains our payload
      queryParams
    }
  });

  if (oauthError) {
    console.error("Error starting Google link process with Supabase:", oauthError);
    localStorage.removeItem('google_link_csrf_token'); // Clean up CSRF token on immediate error
    // Consider re-throwing or returning an error object for the caller to handle
    throw new Error(`Supabase OAuth initiation failed: ${oauthError.message}`);
  }
  console.log("initiateGoogleLink: supabase.auth.signInWithOAuth called. User should be redirected to Google shortly.");
}

// Helper function to check if the current user has all the required Google scopes stored
export async function checkUserHasGoogleScopes(requiredScopes: string[]): Promise<boolean> {
  if (!requiredScopes || requiredScopes.length === 0) {
    return true; // No specific scopes required, so consider it a pass
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) {
    console.warn("[checkUserHasGoogleScopes] User not logged in or error fetching user.", userError);
    return false; // Cannot check scopes if user is not available
  }

  try {
    const { data: tokenData, error: fetchTokenError } = await supabase
      .from('user_google_tokens')
      .select('scopes')
      .eq('user_id', user.id)
      .single();

    if (fetchTokenError) {
      // PGRST116: No rows found. This means no token/scopes stored for the user.
      if (fetchTokenError.code === 'PGRST116') {
        console.log("[checkUserHasGoogleScopes] No Google token/scopes found for user:", user.id);
      } else {
        console.error("[checkUserHasGoogleScopes] Error fetching scopes from DB:", fetchTokenError);
      }
      return false; // No scopes stored or error fetching them
    }

    if (!tokenData || !tokenData.scopes) {
      console.log("[checkUserHasGoogleScopes] No scopes string found in DB for user:", user.id);
      return false; // Scopes string is null or empty
    }

    const storedScopesSet = new Set(tokenData.scopes.split(' '));
    const allRequiredPresent = requiredScopes.every(scope => storedScopesSet.has(scope));

    if (allRequiredPresent) {
      console.log("[checkUserHasGoogleScopes] All required scopes are present for user:", user.id, requiredScopes);
      return true;
    } else {
      console.log("[checkUserHasGoogleScopes] Not all required scopes are present. Required:", requiredScopes, "Stored:", Array.from(storedScopesSet));
      return false;
    }
  } catch (e) {
    console.error("[checkUserHasGoogleScopes] Unexpected error:", e);
    return false;
  }
}
