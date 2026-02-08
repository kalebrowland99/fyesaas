import { supabase } from './supabase';

/**
 * Verify if an invitation token is valid
 * @param token The invitation token to verify
 * @returns Result indicating whether the token is valid
 */
export async function verifyInvitationToken(token: string): Promise<{ valid: boolean; error: any }> {
    try {
        // Try to parse the token as UUID and catch any errors
        let tokenValue: string;
        try {
            // Ensure we have a valid UUID format
            tokenValue = token.replace(/[^a-zA-Z0-9-]/g, '');

            // Add proper UUID validation if needed
            if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tokenValue)) {
                throw new Error('Invalid UUID format');
            }
        } catch (e) {
            console.error('Invalid token format:', e);
            return { valid: false, error: new Error('Invalid invitation token format') };
        }

        console.log('Verifying invitation token:', tokenValue);

        // First check if the invitation exists at all
        const { count, error: countError } = await supabase
            .from('client_invitations')
            .select('*', { count: 'exact', head: true })
            .eq('token', tokenValue);

        if (countError) {
            console.error('Error checking invitation existence:', countError);
            return { valid: false, error: countError };
        }

        // If count is 0, the invitation doesn't exist
        if (count === 0) {
            console.error(`Invitation with token ${tokenValue} not found in database`);
            return {
                valid: false,
                error: new Error('Invitation not found. It may have been deleted, expired, or was never created.')
            };
        }

        // Since the invitation exists, call the validation function to check if it's valid
        const { data, error } = await supabase.rpc('check_invitation_valid', {
            invitation_token: tokenValue
        });

        if (error) {
            console.error('Error verifying invitation token:', error);
            return { valid: false, error };
        }

        return { valid: !!data, error: null };
    } catch (error) {
        console.error('Error in verifyInvitationToken:', error);
        return { valid: false, error };
    }
}

/**
 * Accept an invitation and link it to the current user
 * @param token The invitation token to accept
 * @returns Result indicating whether the invitation was accepted successfully
 */
export async function acceptInvitation(token: string): Promise<{ success: boolean; error: any }> {
    try {
        // Try to parse the token as UUID and catch any errors
        let tokenValue: string;
        try {
            // Ensure we have a valid UUID format
            tokenValue = token.replace(/[^a-zA-Z0-9-]/g, '');

            // Add proper UUID validation if needed
            if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tokenValue)) {
                throw new Error('Invalid UUID format');
            }
        } catch (e) {
            console.error('Invalid token format:', e);
            return { success: false, error: new Error('Invalid invitation token format') };
        }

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

        console.log('Accepting invitation with token:', tokenValue);

        // Call the database function to accept the invitation
        const { data, error } = await supabase.rpc('accept_client_invitation', {
            invitation_token: tokenValue,
            user_id: sessionData.session.user.id
        });

        if (error) {
            console.error('Error accepting invitation:', error);
            return { success: false, error };
        }

        return { success: !!data, error: null };
    } catch (error) {
        console.error('Error in acceptInvitation:', error);
        return { success: false, error };
    }
}

/**
 * Get invitation details for a specific token
 * @param token The invitation token
 * @returns The invitation details including project and client info
 */
export async function getInvitationDetails(token: string): Promise<{ data: any; error: any }> {
    try {
        // Try to parse the token as UUID and catch any errors
        let tokenValue: string;
        try {
            // Ensure we have a valid UUID format
            tokenValue = token.replace(/[^a-zA-Z0-9-]/g, '');

            // Add proper UUID validation if needed
            if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(tokenValue)) {
                throw new Error('Invalid UUID format');
            }
        } catch (e) {
            console.error('Invalid token format:', e);
            return { data: null, error: new Error('Invalid invitation token format') };
        }

        console.log('Looking up invitation with token:', tokenValue);

        // First, check if this invitation exists by doing a count query
        const { count, error: countError } = await supabase
            .from('client_invitations')
            .select('*', { count: 'exact', head: true })
            .eq('token', tokenValue);

        if (countError) {
            console.error('Error checking invitation existence:', countError);
            return { data: null, error: countError };
        }

        // If count is 0, the invitation doesn't exist
        if (count === 0) {
            console.error(`Invitation with token ${tokenValue} not found in database`);
            return {
                data: null,
                error: new Error('Invitation not found. It may have been deleted, expired, or was never created.')
            };
        }

        // Now get the full details since we know it exists
        const { data, error } = await supabase
            .from('client_invitations')
            .select(`
                id,
                status,
                expires_at,
                project:projects(id, project_name, client_name, stage),
                client:clients(id, full_name, email)
            `)
            .eq('token', tokenValue)
            .single();

        if (error) {
            console.error('Error fetching invitation details:', error);
            return { data: null, error };
        }

        return { data, error: null };
    } catch (error) {
        console.error('Error in getInvitationDetails:', error);
        return { data: null, error };
    }
}

/**
 * Generate a shareable invitation link for a client
 * @param projectId Project ID
 * @param invitationToken Unique invitation token
 * @returns URL that can be manually shared
 */
export function generateInvitationLink(projectId: string, invitationToken: string): string {
    // Ensure the token is clean (just the UUID)
    const cleanToken = invitationToken.replace(/[^a-zA-Z0-9-]/g, '');

    // Add additional validation if needed
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanToken)) {
        console.warn('Invalid UUID format for invitation token', invitationToken);
    }

    return `${window.location.origin}/invitation?project=${projectId}&token=${cleanToken}`;
}

/**
 * Manually copy an invitation link to clipboard
 * @param projectId Project ID
 * @param invitationToken Unique invitation token
 * @returns Success flag indicating whether copy operation worked
 */
export async function copyInvitationLink(projectId: string, invitationToken: string): Promise<boolean> {
    try {
        const link = generateInvitationLink(projectId, invitationToken);
        await navigator.clipboard.writeText(link);
        return true;
    } catch (error) {
        console.error('Failed to copy invitation link:', error);
        return false;
    }
} 