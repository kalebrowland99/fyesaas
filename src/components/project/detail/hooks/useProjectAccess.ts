import { useState, useEffect } from 'react';
import { supabase } from '../../../../lib/supabase';

/**
 * Hook to check if the current user has access to view a project
 * Access is granted if:
 * 1. User is the owner of the project
 * 2. User is a client with a user account linked to a project participant
 */
export const useProjectAccess = (projectId: string | undefined) => {
    const [hasAccess, setHasAccess] = useState(false);
    const [accessLoading, setAccessLoading] = useState(true);
    const [accessError, setAccessError] = useState<string | null>(null);
    const [userRole, setUserRole] = useState<'owner' | 'client' | null>(null);

    useEffect(() => {
        const checkAccess = async () => {
            if (!projectId) {
                setHasAccess(false);
                setAccessLoading(false);
                return;
            }

            try {
                // First check if user is authenticated
                const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

                if (sessionError) {
                    throw new Error('Authentication error: ' + sessionError.message);
                }

                if (!sessionData.session?.user?.id) {
                    // Not authenticated
                    setHasAccess(false);
                    setAccessLoading(false);
                    return;
                }

                const userId = sessionData.session.user.id;

                // Method 1: Check if user is the project owner
                const { data: projectData, error: projectError } = await supabase
                    .from('projects')
                    .select('user_id')
                    .eq('id', projectId)
                    .single();

                if (projectError && projectError.code !== 'PGRST116') { // Not found error
                    throw new Error('Error checking project access: ' + projectError.message);
                }

                if (projectData && projectData.user_id === userId) {
                    // User is the project owner
                    setHasAccess(true);
                    setUserRole('owner');
                    setAccessLoading(false);
                    return;
                }

                // Method 2: Check if user is a client linked to a project participant
                const { data: participantData, error: participantError } = await supabase
                    .from('project_participants')
                    .select(`
            id,
            client:clients(
              id,
              user_account_id
            )
          `)
                    .eq('project_id', projectId)
                    .filter('client.user_account_id', 'eq', userId);

                if (participantError) {
                    throw new Error('Error checking participant access: ' + participantError.message);
                }

                // If we found participant records, the user has access as a client
                if (participantData && participantData.length > 0) {
                    setHasAccess(true);
                    setUserRole('client');
                } else {
                    setHasAccess(false);
                    setUserRole(null);
                }

            } catch (err) {
                console.error('Error in useProjectAccess:', err);
                setAccessError(err instanceof Error ? err.message : 'Unknown error checking project access');
                setHasAccess(false);
            } finally {
                setAccessLoading(false);
            }
        };

        checkAccess();
    }, [projectId]);

    return {
        hasAccess,
        accessLoading,
        accessError,
        userRole,
    };
}; 