import { supabase } from './supabase';
import { ProjectParticipant, ProjectParticipantFormData } from '../types/project';
import { createClient } from './clientService';
import { ClientFormData } from '../types/client';
import { updateProjectClientName } from './projectService';
import { recordProjectEvent } from './activityService';

export async function getProjectParticipants(projectId: string): Promise<{ data: ProjectParticipant[] | null, error: any }> {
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

    // Fetch participants with joined client data
    const { data, error } = await supabase
      .from('project_participants')
      .select(`
        *,
        client:clients(
          id,
          full_name,
          email,
          phone_number,
          organization,
          job_title,
          user_account_id
        )
      `)
      .eq('project_id', projectId)
      .eq('user_id', sessionData.session.user.id)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching project participants:', error);
      return { data: null, error };
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error in getProjectParticipants:', error);
    return { data: null, error };
  }
}

export async function addProjectParticipant(participantData: ProjectParticipantFormData): Promise<{ data: ProjectParticipant | null, error: any }> {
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

    let clientId = participantData.client_id;

    // If no client_id but client data is provided, create a new client
    if (!clientId && participantData.client) {
      const clientData = participantData.client as ClientFormData;

      const { data: newClientData, error: clientError } = await createClient(clientData);

      if (clientError) {
        console.error('Error creating client:', clientError);
        return { data: null, error: clientError };
      }

      // Extract the client ID (handle both array and single object responses)
      if (Array.isArray(newClientData) && newClientData.length > 0) {
        clientId = newClientData[0].id;
      } else if (newClientData && newClientData.id) {
        clientId = newClientData.id;
      } else {
        return { data: null, error: new Error('Failed to retrieve ID of created client') };
      }
    }

    if (!clientId) {
      return { data: null, error: new Error('Client ID is required') };
    }

    // Add the participant to the project
    const { data, error } = await supabase
      .from('project_participants')
      .insert([{
        project_id: participantData.project_id,
        client_id: clientId,
        role: participantData.role,
        notes: participantData.notes,
        user_id: sessionData.session.user.id
      }])
      .select(`
        *,
        client:clients(
          id,
          full_name,
          email,
          phone_number,
          organization,
          job_title
        )
      `)
      .single();

    if (error) {
      console.error('Error adding project participant:', error);
      return { data: null, error };
    }

    // Record the activity for adding participant
    try {
      const clientName = data.client ? data.client.full_name : 'Client';
      await recordProjectEvent(
        participantData.project_id,
        'participant_added',
        `Added participant: ${clientName}`,
        {
          entity_id: data.id,
          entity_name: clientName,
          entity_type: 'participant'
        }
      );
    } catch (activityError) {
      console.error('Error recording participant added activity:', activityError);
      // Don't fail the operation if activity recording fails
    }

    return { data, error: null };
  } catch (error) {
    console.error('Error in addProjectParticipant:', error);
    return { data: null, error };
  }
}

export async function removeProjectParticipant(participantId: string): Promise<{ success: boolean, error: any }> {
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

    // First get the participant to know the project_id
    const { data: participant } = await supabase
      .from('project_participants')
      .select('project_id')
      .eq('id', participantId)
      .single();

    if (!participant) {
      return { success: false, error: new Error('Participant not found') };
    }

    const projectId = participant.project_id;

    // Delete the participant
    const { error } = await supabase
      .from('project_participants')
      .delete()
      .eq('id', participantId)
      .eq('user_id', sessionData.session.user.id);

    if (error) {
      console.error('Error removing project participant:', error);
      return { success: false, error };
    }

    // Record the removal activity with basic information
    try {
      await recordProjectEvent(
        projectId,
        'participant_removed',
        `Removed participant from project`,
        {
          entity_id: participantId,
          entity_type: 'participant'
        }
      );
    } catch (activityError) {
      console.error('Error recording participant removed activity:', activityError);
      // Don't fail the operation if activity recording fails
    }

    // After removing, check if there are any participants left
    const { data: remainingParticipants, error: fetchError } = await supabase
      .from('project_participants')
      .select(`
        client:clients(
          full_name
        )
      `)
      .eq('project_id', projectId)
      .eq('user_id', sessionData.session.user.id);

    if (fetchError) {
      console.error('Error fetching remaining participants:', fetchError);
      // Continue anyway as the main operation succeeded
    } else {
      // Update the project's client_name based on remaining participants
      let clientNames = '';

      if (remainingParticipants && remainingParticipants.length > 0) {
        const names: string[] = [];

        remainingParticipants.forEach(p => {
          if (p.client) {
            if (Array.isArray(p.client) && p.client.length > 0) {
              const clientObj = p.client[0];
              if (clientObj && typeof clientObj === 'object' && 'full_name' in clientObj) {
                const name = clientObj.full_name;
                if (name && typeof name === 'string') names.push(name);
              }
            } else if (typeof p.client === 'object' && 'full_name' in p.client) {
              const name = p.client.full_name;
              if (name && typeof name === 'string') names.push(name);
            }
          }
        });

        clientNames = names.join(', ');
      }

      // Update the project with the new client names string
      updateProjectClientName(projectId, clientNames).catch(err =>
        console.error('Error updating project client name:', err)
      );
    }

    return { success: true, error: null };
  } catch (error) {
    console.error('Error in removeProjectParticipant:', error);
    return { success: false, error };
  }
}

export async function getClientProjects(clientId: string): Promise<{ data: any[] | null, error: any }> {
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

    // Fetch projects through participants table with joined project data
    const { data, error } = await supabase
      .from('project_participants')
      .select(`
        id,
        role,
        project:projects(
          id,
          project_name,
          project_type,
          stage
        )
      `)
      .eq('client_id', clientId)
      .eq('user_id', sessionData.session.user.id);

    if (error) {
      console.error('Error fetching client projects:', error);
      return { data: null, error };
    }

    // Transform the data to make it easier to use
    const projectsData = data.map(item => ({
      participantId: item.id,
      role: item.role,
      ...item.project
    }));

    return { data: projectsData, error: null };
  } catch (error) {
    console.error('Error in getClientProjects:', error);
    return { data: null, error };
  }
}

export async function inviteClientToProject(clientId: string, projectId: string): Promise<{ success: boolean; error: any; invitationToken?: string }> {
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

    // Fetch client data
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .select('id, full_name, email, user_account_id')
      .eq('id', clientId)
      .single();

    if (clientError || !client) {
      console.error('Error fetching client:', clientError);
      return { success: false, error: clientError || new Error('Client not found') };
    }

    // If client already has a user account
    if (client.user_account_id) {
      // Client already has access, so we're done
      return { success: true, error: null };
    }

    // Check rate limiting for invitations
    // We'll use localStorage to track invitations
    const invitationsKey = 'gummybook_invitations';
    const now = Date.now();
    const invitationHistory = JSON.parse(localStorage.getItem(invitationsKey) || '[]');

    // Remove entries older than 1 hour
    const recentInvitations = invitationHistory.filter(
      (invite: { timestamp: number }) => now - invite.timestamp < 60 * 60 * 1000
    );

    // Check if we've sent more than 5 invitations in the last hour
    if (recentInvitations.length >= 5) {
      return {
        success: false,
        error: new Error('You have sent too many invitations recently. Please try again later.')
      };
    }

    // Check if we've already invited this email in the last 10 minutes
    const recentInvitationToSameEmail = recentInvitations.find(
      (invite: { email: string, timestamp: number }) =>
        invite.email === client.email && (now - invite.timestamp < 10 * 60 * 1000)
    );

    if (recentInvitationToSameEmail) {
      return {
        success: false,
        error: new Error(`You've already sent an invitation to ${client.email} recently. Please wait before sending another.`)
      };
    }

    // Store the client's email in localStorage for the login page to pick up
    localStorage.setItem('invitedEmail', client.email);

    // Create a direct invitation record in the database instead of relying on Supabase's email system
    try {
      // Generate a unique invitation token
      const invitationToken = crypto.randomUUID();
      const redirectUrl = `${window.location.origin}/invitation?project=${projectId}&token=${invitationToken}`;

      // Store invitation in our database
      const { error: inviteError } = await supabase
        .from('client_invitations')
        .insert([{
          client_id: clientId,
          project_id: projectId,
          invited_by: sessionData.session.user.id,
          token: invitationToken,
          expires_at: new Date(now + 7 * 24 * 60 * 60 * 1000), // 7 days from now
          status: 'pending'
        }]);

      if (inviteError) {
        console.error('Error creating invitation record:', inviteError);
        return { success: false, error: inviteError };
      }

      // Try to send email via Supabase OTP
      let emailSent = false;
      try {
        const { error: otpError } = await supabase.auth.signInWithOtp({
          email: client.email,
          options: {
            emailRedirectTo: redirectUrl,
          }
        });

        if (otpError) {
          // If rate limited or other error, we'll just rely on the database record
          // The user can manually send the invitation link to the client
          console.error('Email sending failed, but invitation was created:', otpError);

          if (otpError.message && otpError.message.includes('rate limit')) {
            console.error('Email rate limit exceeded:', otpError);

            // Log the invitation link to console for manual sharing
            const manualInvitationLink = `${window.location.origin}/invitation?project=${projectId}&token=${invitationToken}`;
            console.log('=====================================================');
            console.log('INVITATION LINK (email sending failed due to rate limit):');
            console.log(manualInvitationLink);
            console.log('Copy this link and send it manually to the client');
            console.log('=====================================================');

            return {
              success: true,
              error: new Error('Invitation created, but email could not be sent due to rate limits. You may need to manually share the project link with the client.'),
              invitationToken
            };
          }
        } else {
          emailSent = true;
        }
      } catch (emailError) {
        console.error('Email sending error:', emailError);

        // Log the invitation link to console for manual sharing
        const manualInvitationLink = `${window.location.origin}/invitation?project=${projectId}&token=${invitationToken}`;
        console.log('=====================================================');
        console.log('INVITATION LINK (email sending failed):');
        console.log(manualInvitationLink);
        console.log('Copy this link and send it manually to the client');
        console.log('=====================================================');

        emailSent = false;
        // Continue anyway since we created the invitation record
      }

      // Add this invitation to our tracking
      recentInvitations.push({
        email: client.email,
        timestamp: now
      });
      localStorage.setItem(invitationsKey, JSON.stringify(recentInvitations));

      // Record the activity    
      try {
        await recordProjectEvent(
          projectId,
          'participant_invited',
          `Invited ${client.full_name} to access the project`,
          {
            entity_id: client.id,
            entity_name: client.full_name,
            entity_type: 'participant'
          }
        );
      } catch (activityError) {
        console.error('Error recording invitation activity:', activityError);
        // Don't fail the operation if activity recording fails    
      }

      // If email couldn't be sent, return the token so it can be manually shared
      if (!emailSent) {
        return {
          success: true,
          error: new Error('Invitation created, but email could not be sent due to rate limits. You may need to manually share the project link with the client.'),
          invitationToken
        };
      }

      // Return the invitation token in case manual sharing is needed
      return { success: true, error: null, invitationToken };

    } catch (inviteError) {
      console.error('Error creating invitation:', inviteError);
      return { success: false, error: inviteError };
    }
  } catch (error) {
    console.error('Error in inviteClientToProject:', error);
    return { success: false, error };
  }
} 