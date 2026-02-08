import { supabase } from './supabase';
import { ProjectActivity } from '../types/project';

/**
 * Logs an activity for a project
 */
export async function logProjectActivity(
  activityData: Omit<ProjectActivity, 'id' | 'user_id' | 'created_at' | 'updated_at'>
): Promise<{ success: boolean; data: ProjectActivity | null; error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      console.error('Session error:', sessionError);
      return { success: false, data: null, error: sessionError };
    }

    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { success: false, data: null, error: authError };
    }

    // Insert the activity with the current user's ID
    const { data, error } = await supabase
      .from('project_activities')
      .insert([{
        ...activityData,
        user_id: sessionData.session.user.id
      }])
      .select()
      .single();

    if (error) {
      console.error('Error logging project activity:', error);
      return { success: false, data: null, error };
    }

    return { success: true, data, error: null };
  } catch (error) {
    console.error('Error in logProjectActivity:', error);
    return { success: false, data: null, error };
  }
}

/**
 * Gets activities for a specific project
 */
export async function getProjectActivities(
  projectId: string
): Promise<{ data: ProjectActivity[] | null; error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      console.error('Session error:', sessionError);
      return { data: null, error: sessionError };
    }

    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { data: null, error: authError };
    }

    // Fetch activities for the project
    const { data, error } = await supabase
      .from('project_activities')
      .select('*')
      .eq('project_id', projectId)
      .eq('user_id', sessionData.session.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching project activities:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error in getProjectActivities:', error);
    return { data: null, error };
  }
}

/**
 * Adds a comment to a project
 */
export async function addProjectComment(
  projectId: string,
  comment: string
): Promise<{ success: boolean; data: ProjectActivity | null; error: any }> {
  try {
    return await logProjectActivity({
      project_id: projectId,
      activity_type: 'comment_added',
      description: comment,
      is_private: false
    });
  } catch (error) {
    console.error('Error in addProjectComment:', error);
    return { success: false, data: null, error };
  }
}

/**
 * Marks specific activities when significant events happen in the project lifecycle
 */
export function recordProjectEvent(
  projectId: string, 
  eventType: ProjectActivity['activity_type'], 
  description: string,
  metadata?: ProjectActivity['metadata']
): Promise<{ success: boolean; data: ProjectActivity | null; error: any }> {
  return logProjectActivity({
    project_id: projectId,
    activity_type: eventType,
    description,
    metadata,
    is_private: false
  });
} 