import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { storeGoogleTokenForUser } from '../../lib/googleApi';
import type { AuthChangeEvent, Session, Subscription } from '@supabase/supabase-js';
import Spinner from '../common/Spinner';

// Helper to decode Base64 string to JSON object
// Ensure this is robust and handles potential errors
function base64ToJson<T>(str?: string | null): T | null {
  if (!str) return null;
  try {
    // atob is a standard browser function for Base64 decoding
    const json = atob(str);
    return JSON.parse(json) as T;
  } catch (e) {
    console.error("AuthCallback: Error decoding/parsing base64 string (base64ToJson):", e, "Input string:", str);
    return null;
  }
}

interface LinkPayload {
  oui: string; // original user id
  cst: string; // csrf token
  rurl: string; // final redirect url
  rqs?: string; // requested scopes string (optional for backward compatibility if needed)
}

// Helper to extract query parameters
const getParameterByName = (name: string, url: string) => {
  name = name.replace(/\[\[\]]/g, "\\$&");
  const regex = new RegExp("[?&]" + name + "(=([^&#]*)|&|#|$)"),
    results = regex.exec(url);
  if (!results) return null;
  if (!results[2]) return '';
  return decodeURIComponent(results[2].replace(/\+/g, " "));
};

// This component handles the OAuth callback from providers like Google
export default function AuthCallback() {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  const authSubscriptionRef = useRef<Subscription | null>(null);
  const fallbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasHandledCallbackRef = useRef<boolean>(false); // Prevents multiple handling
  const mountedRef = useRef<boolean>(true); // Tracks if component is mounted

  useEffect(() => {
    mountedRef.current = true;
    console.log("AuthCallback: Mounted. Full URL:", window.location.href);

    const cleanup = () => {
      console.log("AuthCallback: Running cleanup logic...");
      if (authSubscriptionRef.current) {
        authSubscriptionRef.current.unsubscribe();
        authSubscriptionRef.current = null;
        console.log("AuthCallback: Unsubscribed from onAuthStateChanged.");
      }
      if (fallbackTimeoutRef.current) {
        clearTimeout(fallbackTimeoutRef.current);
        fallbackTimeoutRef.current = null;
        console.log("AuthCallback: Cleared fallback timeout.");
      }
    };

    const handleLinkingFlow = async (): Promise<boolean> => {
      console.log("AuthCallback: Checking for linking flow...");
      const queryParams = new URLSearchParams(window.location.search);
      const encodedLinkPayload = queryParams.get('link_payload');

      if (!encodedLinkPayload) {
        console.log("AuthCallback: No 'link_payload' in query. Not a linking flow.");
        return false; // Not a linking flow, or payload missing
      }

      if (hasHandledCallbackRef.current) {
        console.log("AuthCallback (Linking): Already handled.");
        return true;
      }
      hasHandledCallbackRef.current = true;
      setIsLoading(true);
      console.log("AuthCallback (Linking): Detected 'link_payload'. Processing...");

      const decodedPayload = base64ToJson<LinkPayload>(decodeURIComponent(encodedLinkPayload));
      const storedCsrfToken = localStorage.getItem('google_link_csrf_token');
      localStorage.removeItem('google_link_csrf_token'); // Clean up

      if (!decodedPayload) {
        console.error("AuthCallback (Linking): Failed to decode link_payload.");
        setError("Invalid linking request (payload decode).");
        setIsLoading(false);
        navigate('/dashboard?error=link_payload_invalid');
        return true;
      }

      console.log("AuthCallback (Linking): Decoded payload:", decodedPayload, "Stored CSRF:", storedCsrfToken);
      if (!storedCsrfToken || storedCsrfToken !== decodedPayload.cst) {
        console.error("AuthCallback (Linking): CSRF token mismatch.");
        setError("Account linking failed (security check).");
        setIsLoading(false);
        navigate('/dashboard?error=link_csrf_mismatch');
        return true;
      }

      console.log("[AuthCallback (Linking) DEBUG] Full Callback URL:", window.location.href);
      console.log("[AuthCallback (Linking) DEBUG] URL Hash:", window.location.hash);
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      console.log("[AuthCallback (Linking) DEBUG] Parsed Hash Params:", Object.fromEntries(hashParams.entries()));

      // Correctly get Google's provider tokens, not Supabase's session tokens from the hash
      const googleAccessToken = hashParams.get('provider_token');
      const googleRefreshToken = hashParams.get('provider_refresh_token');

      // Get scopes from the decoded payload
      const scopesArrayFromPayload = decodedPayload.rqs ? decodedPayload.rqs.split(' ') : null;
      console.log("[AuthCallback (Linking) DEBUG] Scopes from decoded payload (rqs):", scopesArrayFromPayload);

      if (!googleAccessToken) {
        console.error("AuthCallback (Linking): No Google provider_token in URL hash.");
        const sbErrorCode = queryParams.get('error');
        const sbErrorDesc = queryParams.get('error_description');
        setError(sbErrorDesc || sbErrorCode || "Linking failed: Google token not found in callback.");
        setIsLoading(false);
        navigate('/dashboard?link_error=no_provider_token');
        return true;
      }

      console.log("AuthCallback (Linking): Google Provider Access Token acquired.");
      try {
        const { data: { user: currentSupabaseUser } } = await supabase.auth.getUser();
        // Ensure we have the email of the user who initiated the linking
        const userEmailForToken = decodedPayload.oui === currentSupabaseUser?.id
          ? currentSupabaseUser?.email
          : localStorage.getItem('user_email') || 'linked_user_unknown@example.com';

        await storeGoogleTokenForUser(
          decodedPayload.oui, // The original user ID who is linking their account
          googleAccessToken,    // Google's access token
          googleRefreshToken || null, // Google's refresh token
          null, // expiresIn - can be derived or ignored if refresh token is primary
          scopesArrayFromPayload, // Pass scopes from payload
          userEmailForToken   // Email of the user
        );
        console.log(`AuthCallback (Linking): Google Provider Token stored for original user ${decodedPayload.oui}`);
        window.history.replaceState({}, document.title, window.location.pathname);

        // First try to use the redirect URL from the payload
        let redirectUrl = decodedPayload.rurl;

        // If no URL in payload, check localStorage for the backup
        if (!redirectUrl) {
          const storedRedirectPath = localStorage.getItem('google_auth_return_path');
          console.log(`AuthCallback (Linking): No rurl in payload, checking localStorage: ${storedRedirectPath}`);

          if (storedRedirectPath) {
            redirectUrl = `${window.location.origin}${storedRedirectPath}`;
            console.log(`AuthCallback (Linking): Using stored path: ${redirectUrl}`);
          } else {
            // Last resort fallback
            redirectUrl = '/dashboard?linked=true';
            console.log(`AuthCallback (Linking): No stored path, using default: ${redirectUrl}`);
          }
        }

        console.log(`AuthCallback (Linking): Redirecting to: ${redirectUrl}`);
        navigate(redirectUrl);
      } catch (storeError: any) {
        console.error("AuthCallback (Linking): Error storing token:", storeError);
        setError(`Failed to finalize Google connection: ${storeError.message}.`);
        setIsLoading(false);
        navigate('/dashboard?link_error=storage_failed');
      }
      return true; // Linking flow handled
    };

    const handleStandardAuth = () => {
      if (hasHandledCallbackRef.current) {
        console.log("AuthCallback (Standard): Callback already handled, skipping standard auth setup.");
        return;
      }
      console.log("AuthCallback (Standard): Setting up onAuthStateChanged listener and fallback.");

      const authResult = supabase.auth.onAuthStateChange(async (event: AuthChangeEvent, session: Session | null) => {
        if (hasHandledCallbackRef.current && (event as string) !== 'USER_DELETED' && (event as string) !== 'USER_UPDATED') {
          console.log(`AuthCallback (Standard Listener): Already handled, event: ${event}.`);
          return;
        }
        console.log(`AuthCallback (Standard Listener): Event - ${event}, Session: ${!!session}`);

        // If an event occurs that implies resolution (good or bad), mark handled and cleanup.
        // Critical to check if component still mounted.
        if (!mountedRef.current) {
          console.log("AuthCallback (Standard Listener): Component unmounted during event. Aborting.");
          cleanup(); // Ensure cleanup even if aborting.
          return;
        }

        if (event === 'SIGNED_IN' || (event === 'INITIAL_SESSION' && session)) {
          if (hasHandledCallbackRef.current) return; // Double check
          hasHandledCallbackRef.current = true;
          cleanup();
          console.log("AuthCallback (Standard Listener): SIGNED_IN or INITIAL_SESSION with session.");

          console.log("[AuthCallback (Standard Listener) DEBUG] Full Callback URL:", window.location.href);
          console.log("[AuthCallback (Standard Listener) DEBUG] URL Hash:", window.location.hash);
          const hashParams = new URLSearchParams(window.location.hash.substring(1));
          console.log("[AuthCallback (Standard Listener) DEBUG] Parsed Hash Params:", Object.fromEntries(hashParams.entries()));

          const googleProviderToken = hashParams.get('provider_token'); // Specifically get provider_token
          const googleProviderRefreshToken = hashParams.get('provider_refresh_token'); // Specifically get provider_refresh_token

          // For standard initial SIGNED_IN, newScopesArray should be the minimal set (profile, email, openid)
          // or null if relying on storeGoogleTokenForUser's default. Since initial scopes are fixed, let's pass null 
          // to let storeGoogleTokenForUser use its PROFILE_SCOPES default if no existing scopes.
          // If specific scopes were reliably in the hash for SIGNED_IN, we could parse them, but they aren't.
          const initialSignInScopesArray = null;

          // Only store if we truly have Google's provider tokens
          if (session?.user && googleProviderToken) {
            console.log("AuthCallback (Standard Listener): Storing Google provider token for standard login. Scopes intended (initial):", initialSignInScopesArray);
            try {
              await storeGoogleTokenForUser(
                session.user.id,
                googleProviderToken, // Use the explicitly fetched googleProviderToken
                googleProviderRefreshToken || null,
                null, // expiresIn
                initialSignInScopesArray, // Pass null for initial login scopes
                session.user.email || 'unknown@example.com'
              );
            } catch (e: any) {
              console.error("AuthCallback (Standard Listener): Error storing token:", e);
              setError(`Failed to store Google token: ${e.message}`);
              setIsLoading(false); // Keep user on page to see error
              return;
            }
          }
          navigate('/dashboard');
        } else if ((event as string) === 'SIGN_OUT' || ((event as string) === 'USER_DELETED')) {
          if (hasHandledCallbackRef.current && (event as string) !== 'USER_DELETED') return; // USER_DELETED might need handling even if another path was taken
          hasHandledCallbackRef.current = true;
          cleanup();
          navigate('/login');
        } else if (event === 'PASSWORD_RECOVERY') {
          if (hasHandledCallbackRef.current) return;
          hasHandledCallbackRef.current = true;
          cleanup();
          navigate('/update-password');
        } else if (event === 'INITIAL_SESSION' && !session && !window.location.hash.includes('access_token')) {
          // This case means initial check, no session, and no tokens in hash (so not a direct Supabase redirect with session)
          // Could be an error from Supabase in query params, or just genuinely no session.
          const queryParams = new URLSearchParams(window.location.search);
          const errorCode = queryParams.get('error_code') || queryParams.get('error');
          const errorDescription = queryParams.get('error_description');
          if (errorCode || errorDescription) {
            if (hasHandledCallbackRef.current) return;
            hasHandledCallbackRef.current = true;
            cleanup();
            console.error(`AuthCallback (Standard Listener): OAuth error in query params: ${errorCode} - ${errorDescription}`);
            setError(`Login failed: ${errorDescription || errorCode}. Please try again.`);
            setIsLoading(false);
          } else {
            console.log("AuthCallback (Standard Listener): INITIAL_SESSION, no session, no tokens in hash, no error in query. Rely on fallback or user action.");
            // Do not set isLoading to false here, let fallback handle or if other events fire.
          }
        }
        // Other events like TOKEN_REFRESHED, USER_UPDATED are generally handled by Supabase client,
        // but if they are the *first* sign of a session, we might navigate.
        else if ((event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') && session && !hasHandledCallbackRef.current) {
          hasHandledCallbackRef.current = true;
          cleanup();
          console.log(`AuthCallback (Standard Listener): ${event} with session, navigating to dashboard.`);
          navigate('/dashboard');
        }
      });
      authSubscriptionRef.current = authResult.data.subscription;

      fallbackTimeoutRef.current = setTimeout(() => {
        if (!mountedRef.current || hasHandledCallbackRef.current) return;
        cleanup();
        console.warn("AuthCallback (Standard Fallback): Timeout. Manually checking session.");

        supabase.auth.getSession().then(async ({ data: currentData, error: currentSessionError }) => {
          if (!mountedRef.current || hasHandledCallbackRef.current) return;
          hasHandledCallbackRef.current = true;

          if (currentSessionError) {
            console.error('AuthCallback (Standard Fallback): Error getting session:', currentSessionError);
            setError("Failed to get session. Please try login.");
            setIsLoading(false);
            return;
          }
          if (currentData.session) {
            console.log('AuthCallback (Standard Fallback): Session found. Navigating to dashboard.');
            // Similar token storing logic as in onAuthStateChanged if hash params are present
            console.log("[AuthCallback (Standard Fallback) DEBUG] Full Callback URL:", window.location.href);
            console.log("[AuthCallback (Standard Fallback) DEBUG] URL Hash:", window.location.hash);
            const hashParamsFromFallback = new URLSearchParams(window.location.hash.substring(1)); // Use a different variable name to avoid conflict with outer scope
            console.log("[AuthCallback (Standard Fallback) DEBUG] Parsed Hash Params:", Object.fromEntries(hashParamsFromFallback.entries()));

            const googleProviderTokenFallback = hashParamsFromFallback.get('provider_token'); // Specifically get provider_token
            const googleProviderRefreshTokenFallback = hashParamsFromFallback.get('provider_refresh_token'); // Specifically get provider_refresh_token

            // For fallback, similar to standard auth, assume initial scopes or rely on storeGoogleTokenForUser default.
            const fallbackScopesArray = null;

            // Only store if we truly have Google's provider tokens
            if (currentData.session.user && googleProviderTokenFallback) {
              try {
                await storeGoogleTokenForUser(
                  currentData.session.user.id,
                  googleProviderTokenFallback,
                  googleProviderRefreshTokenFallback || null,
                  null, // expiresIn
                  fallbackScopesArray, // Pass null for fallback initial scopes
                  currentData.session.user.email || 'unknown@example.com'
                );
              } catch (e: any) { setError(`Token store (fallback): ${e.message}`); }
            }
            navigate('/dashboard');
          } else {
            const queryParams = new URLSearchParams(window.location.search);
            const errorCode = queryParams.get('error_code') || queryParams.get('error');
            const errorDescription = queryParams.get('error_description');
            if (errorCode || errorDescription) {
              setError(`Login failed (fallback): ${errorDescription || errorCode}.`);
            } else {
              setError("Could not establish a session (fallback).");
            }
            setIsLoading(false);
          }
        }).catch(err => {
          if (!mountedRef.current) return;
          hasHandledCallbackRef.current = true;
          console.error("AuthCallback (Standard Fallback): getSession catch:", err);
          setError("Unexpected error checking session (fallback).");
          setIsLoading(false);
        });
      }, 5000); // Reduced timeout slightly
    };

    // Main execution logic
    (async () => {
      const wasLinkingFlowAndHandled = await handleLinkingFlow();
      if (!wasLinkingFlowAndHandled && mountedRef.current && !hasHandledCallbackRef.current) {
        // Only proceed to standard auth if not a linking flow OR if linking flow determined it's not for it (returned false)
        // AND component is still mounted and callback hasn't been handled by another path.
        handleStandardAuth();
      } else if (wasLinkingFlowAndHandled) {
        console.log("AuthCallback: Linking flow completed (or errored out and handled navigation).");
        // setIsLoading(false) and navigation should be handled within handleLinkingFlow
      } else {
        // This case implies component unmounted or already handled before standard auth could run
        console.log("AuthCallback: Initial checks indicate no further action for standard auth (unmounted or already handled).");
        if (mountedRef.current && !hasHandledCallbackRef.current) {
          // If somehow we are here, mounted, but nothing handled and not loading, set loading false.
          // This is a safeguard, should ideally be handled by specific flows.
          setIsLoading(false);
          console.log("AuthCallback: Safeguard - setting isLoading to false as no flow took over.");
        }
      }
    })();

    return () => {
      mountedRef.current = false;
      cleanup();
      console.log("AuthCallback: Unmounted. Final cleanup.");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigate]); // Keep minimal deps. setError, setIsLoading usually stable.

  if (error) {
    // Optionally: redirect to login or show error message prominently
    // navigate('/login'); // Example redirection
    return (
      <div className="flex items-center justify-center min-h-screen text-red-600">
        Error during authentication: {error}. Please try logging in again.
      </div>
    );
  }

  if (isLoading) {
    // Use a spinner similar to the one in main.tsx/Home.tsx
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex flex-col items-center">
          <Spinner size="h-10 w-10" />
          <h2 className="text-xl font-medium text-gray-700 mt-4">Authenticating...</h2>
        </div>
      </div>
    );
  }

  // If neither loading nor error, it should have redirected.
  // Optionally return null or a fallback UI if redirection somehow fails
  // but useEffect should handle navigation.
  return null;
}
