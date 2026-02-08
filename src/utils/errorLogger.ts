import { supabase } from '../lib/supabase';

// Define error types for better categorization
type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';
type ErrorSource = 'client' | 'server' | 'database' | 'network' | 'unknown';

interface ErrorLogEntry {
  message: string;
  source: ErrorSource;
  severity: ErrorSeverity;
  context?: Record<string, any>;
  stack?: string;
  timestamp: string;
  userId?: string | null;
}

/**
 * Logs an error to the console and optionally to an error logging table
 * in Supabase if available.
 */
export async function logError(
  error: Error | unknown,
  source: ErrorSource = 'unknown',
  severity: ErrorSeverity = 'medium',
  context: Record<string, any> = {}
) {
  // Create a standardized error object
  const errorObj = error instanceof Error
    ? error
    : new Error(error ? String(error) : 'Unknown error');

  // Extract the user ID if available
  const userId = (await supabase.auth.getUser())?.data?.user?.id;

  // Create the error log entry
  const errorLogEntry: ErrorLogEntry = {
    message: errorObj.message,
    source,
    severity,
    context,
    stack: errorObj.stack,
    timestamp: new Date().toISOString(),
    userId
  };

  // Always log to console
  console.error('[ERROR]', {
    message: errorLogEntry.message,
    source: errorLogEntry.source,
    severity: errorLogEntry.severity,
    timestamp: errorLogEntry.timestamp,
    ...(context && Object.keys(context).length > 0 ? { context } : {}),
    ...(errorObj.stack ? { stack: errorObj.stack } : {})
  });

  try {
    // Try to log to Supabase if the table exists
    const { error: tableCheckError } = await supabase
      .from('error_logs')
      .select('id')
      .limit(1);

    // If the table exists, log the error
    if (!tableCheckError) {
      await supabase.from('error_logs').insert(errorLogEntry);
    }
  } catch (loggingError) {
    // Don't throw; just log to console that logging failed
    console.error('Failed to log error to database:', loggingError);
  }

  // Return the error object for potential chaining
  return errorObj;
}

/**
 * Creates a SQL script to set up the error logging table
 * This can be used by administrators to create the table if needed
 */
export function getErrorLogTableSetupSQL() {
  return `
    -- Create the error_logs table for application monitoring
    CREATE TABLE IF NOT EXISTS error_logs (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      message TEXT NOT NULL,
      source TEXT NOT NULL,
      severity TEXT NOT NULL,
      context JSONB,
      stack TEXT,
      timestamp TIMESTAMPTZ NOT NULL,
      user_id UUID REFERENCES auth.users(id),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    -- Allow any authenticated user to insert errors
    CREATE POLICY "Anyone can insert error logs" 
      ON error_logs FOR INSERT 
      WITH CHECK (true);

    -- Only allow admins to view errors
    CREATE POLICY "Only admins can view error logs" 
      ON error_logs FOR SELECT 
      USING (
        auth.uid() IN (
          SELECT id FROM auth.users WHERE email IN ('admin@example.com')
          -- Replace with actual admin emails or use a role-based approach
        )
      );
  `;
}

/**
 * Formats the error message for user display, hiding sensitive information
 */
export function formatErrorForUser(error: Error | unknown): string {
  if (error instanceof Error) {
    // For database errors, provide more user-friendly messages
    if (error.message.includes('42P01')) {
      return 'The system is not fully set up. Please contact the administrator.';
    }
    
    // Generic error handling
    return 'An error occurred. Please try again or contact support if the issue persists.';
  }
  
  return 'Something went wrong. Please try again.';
} 