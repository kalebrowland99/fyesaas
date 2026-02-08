import { supabase } from './supabase';

export interface BugReportData {
  feedback_type: 'bug' | 'suggestion' | 'question';
  subject: string;
  message: string;
  user_email?: string;
  user_name?: string;
  metadata?: Record<string, any>;
}

export interface BugReport extends BugReportData {
  id: string;
  user_id: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  created_at: string;
  updated_at: string;
}

/**
 * Submit a new bug report to the database
 */
export async function submitBugReport(data: BugReportData): Promise<{ success: boolean; error?: string; data?: BugReport }> {
  try {
    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return { success: false, error: 'User not authenticated' };
    }

    // Get user profile for additional info
    const { data: profile } = await supabase
      .from('profiles')
      .select('full_name, email')
      .eq('id', user.id)
      .single();

    // Collect browser/system metadata
    const metadata = {
      userAgent: navigator.userAgent,
      url: window.location.href,
      timestamp: new Date().toISOString(),
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight
      },
      ...data.metadata
    };

    // Prepare the bug report data
    const bugReportData = {
      user_id: user.id,
      feedback_type: data.feedback_type,
      subject: data.subject,
      message: data.message,
      user_email: data.user_email || profile?.email || user.email,
      user_name: data.user_name || profile?.full_name || 'Unknown User',
      metadata
    };

    // Insert the bug report
    const { data: insertedData, error } = await supabase
      .from('bug_reports')
      .insert([bugReportData])
      .select()
      .single();

    if (error) {
      console.error('Error submitting bug report:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: insertedData };
  } catch (error) {
    console.error('Unexpected error submitting bug report:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'An unexpected error occurred' 
    };
  }
}

/**
 * Get bug reports for the current user
 */
export async function getUserBugReports(): Promise<{ success: boolean; error?: string; data?: BugReport[] }> {
  try {
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    
    if (userError || !user) {
      return { success: false, error: 'User not authenticated' };
    }

    const { data, error } = await supabase
      .from('bug_reports')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching bug reports:', error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error('Unexpected error fetching bug reports:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'An unexpected error occurred' 
    };
  }
}

/**
 * Update a bug report status (for admin use)
 */
export async function updateBugReportStatus(
  reportId: string, 
  status: BugReport['status'], 
  priority?: BugReport['priority']
): Promise<{ success: boolean; error?: string }> {
  try {
    const updateData: Partial<BugReport> = { status };
    if (priority) {
      updateData.priority = priority;
    }

    const { error } = await supabase
      .from('bug_reports')
      .update(updateData)
      .eq('id', reportId);

    if (error) {
      console.error('Error updating bug report:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (error) {
    console.error('Unexpected error updating bug report:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'An unexpected error occurred' 
    };
  }
} 