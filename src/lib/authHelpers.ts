import { supabase } from './supabase';

/**
 * Function to handle client user verification after they accept an invitation
 * This should be called when a client logs in after receiving an invitation
 */
export async function verifyClientUser() {
    try {
        // Get current user
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError || !sessionData.session?.user) return;

        const user = sessionData.session.user;

        // Check if we already created a profile for this user
        const { data: existingProfile } = await supabase
            .from('profiles')
            .select('id, user_type')
            .eq('id', user.id)
            .single();

        if (existingProfile && existingProfile.user_type === 'client') {
            // Already set up, no need to continue
            return;
        }

        // Find client with this email
        const { data: clients } = await supabase
            .from('clients')
            .select('id, full_name, email, user_account_id')
            .eq('email', user.email);

        if (!clients || clients.length === 0) return;

        // Update the client with the actual user ID
        await supabase
            .from('clients')
            .update({ user_account_id: user.id })
            .eq('id', clients[0].id);

        // Create a profile for client
        await supabase.from('profiles').upsert({
            id: user.id,
            email: user.email,
            full_name: clients[0].full_name,
            user_type: 'client',
            subscription_plan: 'free',
            created_at: new Date(),
            updated_at: new Date()
        });
    } catch (error) {
        console.error('Error verifying client user:', error);
    }
}

/**
 * Function to check if the current route is a client invitation acceptance
 */
export function isClientInvitation(): boolean {
    const params = new URLSearchParams(window.location.search);
    return params.has('invitation');
} 