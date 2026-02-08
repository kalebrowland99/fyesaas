import { supabase } from './supabase';
import { Project, ProjectFormData, ProjectParticipant, ProjectStage, ProjectType } from '../types/project';
import { recordProjectEvent } from './activityService';

// Extending the ProjectFormData to include stage field
export interface ProjectUpdate extends Partial<ProjectFormData> {
  stage?: string;
  client_name?: string;
}

// Type for project participant with client data
// Using any for client to handle both object and array cases
interface ProjectParticipantWithClient {
  project_id: string;
  client: any;
}

export async function getProjects(): Promise<{ data: Project[] | null, error: any }> {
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

    // Only fetch projects for the authenticated user
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', sessionData.session.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching projects:', error);
    }

    return { data, error };
  } catch (error) {
    console.error('Error fetching projects:', error);
    return { data: null, error };
  }
}

export async function getProjectById(id: string): Promise<{ data: Project | null, error: any }> {
  try {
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

    // Fetch the project by its ID. RLS will handle access control.
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      // Log the error but don't throw here if it's a "no rows" error,
      // as RLS might legitimately prevent access, and .single() will error.
      // The RLS should ensure that if a user doesn't have access, no rows are returned.
      // If .single() throws because 0 rows, 'data' will be null and 'error' will be set.
      // If .single() throws because >1 rows (should not happen for an .eq('id', ...)), 'error' will be set.
      if (error.code === 'PGRST116') { // PGRST116 is "JSON object requested, multiple (or no) rows returned"
        console.warn(`getProjectById: Project with id ${id} not found or access denied by RLS.`, error.message);
      } else {
        console.error('Error fetching project by ID:', error);
      }
    }

    return { data, error };
  } catch (error) { // This catch might be redundant if supabase client handles all errors
    console.error('Catch-all error in getProjectById:', error);
    return { data: null, error };
  }
}

export async function createProject(projectData: ProjectFormData): Promise<{ data: any, error: any }> {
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

    // Add the user_id to the project data
    const dataWithUserId = {
      ...projectData,
      user_id: sessionData.session.user.id
    };

    // Now insert with the user_id included
    const { data, error } = await supabase
      .from('projects')
      .insert([dataWithUserId])
      .select();

    if (error) {
      console.error('Error inserting project:', error);
    } else {
      console.log('Successfully created project:', data);

      // Record activity for project creation
      if (data && data.length > 0) {
        const projectId = data[0].id;
        const projectName = data[0].project_name;

        try {
          await recordProjectEvent(
            projectId,
            'project_created',
            `Created project: ${projectName}`,
            {
              entity_id: projectId,
              entity_name: projectName,
              entity_type: 'project'
            }
          );
        } catch (activityError) {
          console.error('Error recording project creation activity:', activityError);
          // Don't fail the operation if activity recording fails
        }
      }
    }

    return { data, error };
  } catch (error) {
    console.error('Error creating project:', error);
    return { data: null, error };
  }
}

export async function updateProject(id: string, projectData: ProjectUpdate): Promise<{ data: any, error: any }> {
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

    // Include user_id in the match criteria to ensure RLS is satisfied
    const { data, error } = await supabase
      .from('projects')
      .update(projectData)
      .eq('id', id)
      .eq('user_id', sessionData.session.user.id)
      .select();

    if (error) {
      console.error('Error updating project:', error);
    } else if (data && data.length > 0) {
      // Get updated field descriptions for the activity
      let updateDescription = "Updated project";

      // Determine what fields were updated for a more specific description
      const updatedFields: string[] = [];
      if (projectData.project_name) updatedFields.push('name');
      if (projectData.project_type) updatedFields.push('type');
      if (projectData.start_date) updatedFields.push('start date');
      if (projectData.end_date) updatedFields.push('end date');
      if (projectData.stage) updatedFields.push('stage');

      if (updatedFields.length > 0) {
        updateDescription += `: ${updatedFields.join(', ')}`;
      }

      // Record the update activity
      try {
        await recordProjectEvent(
          id,
          'project_updated',
          updateDescription,
          {
            entity_id: id,
            entity_name: data[0].project_name,
            entity_type: 'project'
          }
        );
      } catch (activityError) {
        console.error('Error recording project update activity:', activityError);
        // Don't fail the operation if activity recording fails
      }
    }

    return { data, error };
  } catch (error) {
    console.error('Error updating project:', error);
    return { data: null, error };
  }
}

export async function deleteProject(id: string): Promise<{ data: any, error: any }> {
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

    // Include user_id in the match criteria to ensure RLS is satisfied
    const { data, error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id)
      .eq('user_id', sessionData.session.user.id);

    if (error) {
      console.error('Error deleting project:', error);
    }

    return { data, error };
  } catch (error) {
    console.error('Error deleting project:', error);
    return { data: null, error };
  }
}

/**
 * Resets the end date and end time of a project to NULL
 * This is useful when toggling off the end date in the UI
 */
export async function resetProjectEndDates(projectId: string): Promise<{ success: boolean, error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      console.error('Session error:', sessionError);
      return { success: false, error: sessionError };
    }

    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { success: false, error: authError };
    }

    // Call the database function to reset end dates
    const { error } = await supabase.rpc('reset_project_end_dates', {
      project_id: projectId
    });

    if (error) {
      console.error('Error resetting project end dates:', error);
      return { success: false, error };
    }

    return { success: true, error: null };
  } catch (error) {
    console.error('Error resetting project end dates:', error);
    return { success: false, error };
  }
}

/**
 * Updates the notes for a project
 */
export async function updateProjectNotes(projectId: string, notes: string): Promise<{ success: boolean, error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      console.error('Session error:', sessionError);
      return { success: false, error: sessionError };
    }

    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { success: false, error: authError };
    }

    // Update the project notes
    const { error } = await supabase
      .from('projects')
      .update({ notes })
      .eq('id', projectId)
      .eq('user_id', sessionData.session.user.id);

    if (error) {
      console.error('Error updating project notes:', error);
      return { success: false, error };
    }

    // Record the note added activity
    try {
      // Get the project name for better context
      const { data: projectData } = await supabase
        .from('projects')
        .select('project_name')
        .eq('id', projectId)
        .single();

      const projectName = projectData?.project_name || 'Project';

      await recordProjectEvent(
        projectId,
        'note_added',
        `Updated notes for ${projectName}`,
        {
          entity_id: projectId,
          entity_name: projectName,
          entity_type: 'project'
        }
      );
    } catch (activityError) {
      console.error('Error recording note update activity:', activityError);
      // Don't fail the operation if activity recording fails
    }

    return { success: true, error: null };
  } catch (error) {
    console.error('Error updating project notes:', error);
    return { success: false, error };
  }
}

/**
 * Get projects with associated client information
 * This makes a join query to get the client names for projects
 */
export async function getProjectsWithClients(): Promise<{ data: Project[] | null, error: any }> {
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

    // Get all projects for the user
    const { data: projects, error: projectsError } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', sessionData.session.user.id)
      .order('created_at', { ascending: false });

    if (projectsError) {
      console.error('Error fetching projects:', projectsError);
      return { data: null, error: projectsError };
    }

    if (!projects || projects.length === 0) {
      return { data: [], error: null };
    }

    // Get client information for each project through participants
    const projectIds = projects.map(p => p.id);

    // Fetch participants with client information for all projects
    const { data: participants, error: participantsError } = await supabase
      .from('project_participants')
      .select(`
        project_id,
        client:clients (
          id,
          full_name
        )
      `)
      .in('project_id', projectIds)
      .eq('user_id', sessionData.session.user.id);

    if (participantsError) {
      console.error('Error fetching participants:', participantsError);
      // Continue with just the projects, without client info
    }

    // Combine the project data with client information
    const projectsWithClients = projects.map(project => {
      // Find all participants for this project
      const projectParticipants = participants?.filter(p => p.project_id === project.id) || [];

      // Get distinct client names, filtering out null/undefined values
      let clientNames = '';

      if (projectParticipants.length > 0) {
        const names: string[] = [];

        projectParticipants.forEach(p => {
          // Handle both array and object cases for client
          if (p.client) {
            if (Array.isArray(p.client) && p.client.length > 0) {
              // Array of clients - get the first client's full_name if it exists
              const clientObj = p.client[0]; // Get the first client object
              if (clientObj && typeof clientObj === 'object' && 'full_name' in clientObj) {
                const name = clientObj.full_name;
                if (name && typeof name === 'string') names.push(name);
              }
            } else if (typeof p.client === 'object') {
              // Single client object
              if ('full_name' in p.client) {
                const name = p.client.full_name;
                if (name && typeof name === 'string') names.push(name);
              }
            }
          }
        });

        clientNames = names.join(', ');
      }

      // Also update client_name in the database if it's empty but we have participants
      if (clientNames && !project.client_name) {
        updateProjectClientName(project.id, clientNames).catch(err =>
          console.error(`Failed to update client_name for project ${project.id}:`, err)
        );
      }

      return {
        ...project,
        client_name: clientNames || project.client_name || undefined
      };
    });

    return { data: projectsWithClients, error: null };
  } catch (error) {
    console.error('Error in getProjectsWithClients:', error);
    return { data: null, error };
  }
}

/**
 * Updates the client_name field in the projects table
 */
export async function updateProjectClientName(projectId: string, clientName: string): Promise<{ success: boolean, error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError) {
      console.error('Session error:', sessionError);
      return { success: false, error: sessionError };
    }

    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { success: false, error: authError };
    }

    // Update the project client_name
    const { error } = await supabase
      .from('projects')
      .update({ client_name: clientName })
      .eq('id', projectId)
      .eq('user_id', sessionData.session.user.id);

    if (error) {
      console.error('Error updating project client_name:', error);
      return { success: false, error };
    }

    return { success: true, error: null };
  } catch (error) {
    console.error('Error updating project client_name:', error);
    return { success: false, error };
  }
}

/**
 * Populates client_name for all projects based on their participants
 * This is useful for a one-time migration or data fix
 */
export async function populateAllProjectClientNames(): Promise<{ success: boolean, count: number, error: any }> {
  try {
    // Get all projects with clients first
    const { data: projects } = await getProjectsWithClients();

    if (!projects || projects.length === 0) {
      return { success: true, count: 0, error: null };
    }

    // Keep track of how many projects we updated
    let updateCount = 0;

    // Update each project that has client names from participants but not in the database
    for (const project of projects) {
      if (project.client_name) {
        const { success } = await updateProjectClientName(project.id, project.client_name);
        if (success) updateCount++;
      }
    }

    return { success: true, count: updateCount, error: null };
  } catch (error) {
    console.error('Error in populateAllProjectClientNames:', error);
    return { success: false, count: 0, error };
  }
} 