import { createClient, SupabaseClient } from '@supabase/supabase-js';

// These environment variables should be set in a .env file in a real application
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Check if we're in development mode without proper environment variables
const isDevelopmentWithoutCredentials =
  import.meta.env.DEV &&
  (!supabaseUrl || !supabaseAnonKey ||
    supabaseUrl === 'https://your-project.supabase.co' ||
    supabaseAnonKey === 'your-anon-key');

// Store mock session state for development
let mockSessionActive = true;

// Create a placeholder client for development if no credentials are provided
// This allows the app to run without real Supabase credentials during development
// In a real app, you would use your actual Supabase credentials
let supabase: SupabaseClient;

if (isDevelopmentWithoutCredentials) {
  console.warn(
    '⚠️ Using development mode with mock Supabase client. Authentication and database operations will be simulated. Set up .env file with your Supabase credentials for real functionality.'
  );

  // Mock client for development
  supabase = {
    auth: {
      signUp: async () => ({ data: { user: { id: 'mock-user-id' } }, error: null }),
      signInWithPassword: async () => {
        mockSessionActive = true;
        return {
          data: {
            user: {
              id: 'mock-user-id',
              email: 'user@example.com',
              user_metadata: { full_name: 'Test User' }
            },
            session: { access_token: 'mock-token' }
          },
          error: null
        };
      },
      signInWithOAuth: async () => {
        mockSessionActive = true;
        return {
          data: { url: 'https://example.com/oauth/google' },
          error: null
        };
      },
      signOut: async () => {
        mockSessionActive = false;
        return { error: null };
      },
      getSession: async () => {
        if (mockSessionActive) {
          return {
            data: {
              session: {
                user: {
                  id: 'mock-user-id',
                  email: 'user@example.com',
                  user_metadata: { full_name: 'Test User' }
                }
              }
            },
            error: null
          };
        } else {
          return { data: { session: null }, error: null };
        }
      },
    },
    from: (_table: string) => ({
      insert: async () => ({ data: {}, error: null }),
      select: () => ({
        eq: () => ({
          single: async () => ({ id: 'mock-user-id', full_name: 'Test User', website: 'https://example.com' })
        })
      })
    })
  } as unknown as SupabaseClient;
} else {
  // Create a real Supabase client for interacting with your database
  supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    },
    global: {
      headers: {
        'X-Client-Info': 'supabase-js/2.x vercel-deployment'
      }
    }
  });
}

// Export the client (either real or mock)
export { supabase };

// User-related functions
export async function signUp(email: string, password: string, fullName: string, website?: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        website: website || null
      }
    }
  });

  return { data, error };
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });

  return { data, error };
}

export async function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: 'https://api.gummybook.com/auth/v1/callback',
      queryParams: {
        access_type: 'offline',
        prompt: 'consent'
      },
      scopes: 'email profile openid'
    }
  });
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getSession() {
  const { data, error } = await supabase.auth.getSession();
  return { data, error };
}

// Password reset function
export async function resetPasswordForEmail(email: string) {
  const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  return { data, error };
}

// New function to restore session from localStorage if it gets lost during OAuth
export async function restoreSessionFromLocalStorage() {
  try {
    // Check if we have session tokens in localStorage
    const accessToken = localStorage.getItem('gummybook_session_auth_token');
    const refreshToken = localStorage.getItem('gummybook_session_refresh_token');

    if (!accessToken) {
      console.log("No session tokens found in localStorage to restore");
      return { success: false, error: "No tokens found" };
    }

    // Try to set the session with the stored tokens
    const { data, error } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken || ''
    });

    if (error) {
      console.error("Failed to restore session:", error);
      return { success: false, error };
    }

    if (data?.session) {
      console.log("Successfully restored session for user:", data.session.user.email);
      return { success: true, session: data.session };
    } else {
      return { success: false, error: "No session created" };
    }
  } catch (e) {
    console.error("Error in restoreSessionFromLocalStorage:", e);
    return { success: false, error: e };
  }
}

// Function to create a user profile after sign up
export async function createUserProfile(userId: string, fullName: string, website?: string) {
  let userEmail: string | undefined;
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError) {
      console.warn('createUserProfile: Could not get user from session to extract email:', userError.message);
    } else {
      userEmail = user?.email;
    }
  } catch (e) {
    console.warn('createUserProfile: Exception fetching user email:', e);
  }

  const profileData = {
    id: userId,
    full_name: fullName,
    website: website || null,
    email: userEmail, // Can be undefined if not available, DB should allow NULL or have a trigger for it
    user_type: 'owner', // Default to 'owner' for direct sign-ups
    has_set_password: true, // User signed up with email/password
    onboarding_completed: false, // Set to false to trigger onboarding flow
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    // Explicitly set other common profile fields to null or a default if not provided
    // to ensure consistency, assuming these fields exist in your 'profiles' table.
    subscription_plan: null, // Or your default plan, e.g., 'free'
    subscription_status: null, // e.g., 'trialing', 'active', 'inactive'
    trial_started_at: null,
    trial_ended_at: null,
    // Add any other non-nullable fields from your 'profiles' table here with defaults
  };

  const { data, error } = await supabase
    .from('profiles')
    .insert([profileData]);

  if (error) {
    console.error('Error creating profile in createUserProfile:', error);
    // Potentially add fallback to update user metadata if profile insert fails, as seen in Signup.tsx
    if (error.message.includes('duplicate key value violates unique constraint "profiles_email_key"') && userEmail) {
      // This case might mean a profile with this email exists (e.g. from a client invite)
      // We might want to update it instead of failing, or let Signup.tsx handle it.
      console.warn(`createUserProfile: Profile with email ${userEmail} might already exist.`);
    }
  }

  return { data, error };
} 