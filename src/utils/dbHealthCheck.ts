import { supabase } from '../lib/supabase';

interface TableStatus {
  exists: boolean;
  error?: string;
}

interface DBStatusResult {
  connected: boolean;
  tables: {
    forms: TableStatus;
    form_submissions: TableStatus;
    error_logs: TableStatus;
  };
  error?: string;
}

/**
 * Checks if the database connection is working and if required tables exist
 */
export async function checkDatabaseStatus(): Promise<DBStatusResult> {
  const result: DBStatusResult = {
    connected: false,
    tables: {
      forms: { exists: false },
      form_submissions: { exists: false },
      error_logs: { exists: false }
    }
  };

  try {
    // Check database connection - simple query to verify connection works
    const { data: connectionCheck, error: connectionError } = await supabase
      .from('_test_connection_')
      .select('*')
      .limit(1)
      .single();

    // Check if we have a connection even if there's a table not found error
    // (which is expected since _test_connection_ doesn't actually exist)
    if (connectionError && connectionError.code !== '42P01') {
      // There's a real connection error (not just the expected "table not found" error)
      result.connected = false;
      result.error = connectionError.message;
      return result;
    }

    // If we got here, the connection works
    result.connected = true;

    // Check forms table
    const { data: formsCheck, error: formsError } = await supabase
      .from('forms')
      .select('id')
      .limit(1);

    result.tables.forms.exists = !formsError || formsError.code !== '42P01';
    if (formsError && formsError.code === '42P01') {
      result.tables.forms.error = 'Table does not exist';
    } else if (formsError) {
      result.tables.forms.error = formsError.message;
    }

    // Check form_submissions table
    const { data: submissionsCheck, error: submissionsError } = await supabase
      .from('form_submissions')
      .select('id')
      .limit(1);

    result.tables.form_submissions.exists = !submissionsError || submissionsError.code !== '42P01';
    if (submissionsError && submissionsError.code === '42P01') {
      result.tables.form_submissions.error = 'Table does not exist';
    } else if (submissionsError) {
      result.tables.form_submissions.error = submissionsError.message;
    }

    // Check error_logs table
    const { data: logsCheck, error: logsError } = await supabase
      .from('error_logs')
      .select('id')
      .limit(1);

    result.tables.error_logs.exists = !logsError || logsError.code !== '42P01';
    if (logsError && logsError.code === '42P01') {
      result.tables.error_logs.error = 'Table does not exist';
    } else if (logsError) {
      result.tables.error_logs.error = logsError.message;
    }

    return result;
  } catch (error) {
    result.connected = false;
    result.error = error instanceof Error ? error.message : 'Unknown error during database health check';
    return result;
  }
}

/**
 * Validates that a user is authenticated and returns their ID
 */
export async function validateUser(): Promise<string | null> {
  try {
    const { data, error } = await supabase.auth.getUser();
    
    if (error) {
      console.error('Auth error:', error);
      return null;
    }
    
    return data?.user?.id || null;
  } catch (error) {
    console.error('Error validating user:', error);
    return null;
  }
} 