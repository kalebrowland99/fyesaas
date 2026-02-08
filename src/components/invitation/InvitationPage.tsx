import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, MailCheck, Lock, AlertTriangle } from 'lucide-react';
import { getInvitationDetails, verifyInvitationToken, acceptInvitation } from '../../lib/invitationService';
import { supabase } from '../../lib/supabase';
import Button from '../common/Button';

const InvitationPage: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [invitationDetails, setInvitationDetails] = useState<any>(null);
    const [isValid, setIsValid] = useState(false);
    const [isAccepting, setIsAccepting] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSignedIn, setIsSignedIn] = useState(false);

    // Get token from URL
    const token = searchParams.get('token');
    const projectId = searchParams.get('project');

    useEffect(() => {
        async function checkInvitation() {
            if (!token) {
                setError('No invitation token provided. Please ensure you have the complete invitation link.');
                setLoading(false);
                return;
            }

            console.log('Processing invitation with token:', token);

            // Extract just the UUID part if there are any extra characters
            // This handles potential issues with URL encoding or "eq." prefixes from Supabase
            const cleanToken = token.includes('eq.')
                ? token.split('eq.')[1]
                : token.replace(/[^a-zA-Z0-9-]/g, '');

            console.log('Cleaned token:', cleanToken);

            try {
                // Check if the token has a valid UUID format
                if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(cleanToken)) {
                    setError('This invitation link appears to be malformed. Please ensure you copied the complete link.');
                    setLoading(false);
                    return;
                }

                // First, try to get the invitation details directly
                // This should work for both authenticated and unauthenticated users with our new RLS policy
                console.log('Fetching invitation details directly...');
                const { data: invitationData, error: detailsError } = await supabase
                    .from('client_invitations')
                    .select(`
                        id,
                        status,
                        expires_at,
                        project:projects(id, project_name, client_name, stage),
                        client:clients(id, full_name, email)
                    `)
                    .eq('token', cleanToken)
                    .single();

                if (detailsError || !invitationData) {
                    console.error('Failed to load invitation details:', detailsError);
                    setError(detailsError?.message || 'Could not load invitation details. The invitation may not exist or has expired.');
                    setLoading(false);
                    return;
                }

                // Check if the invitation is expired
                if (invitationData.status !== 'pending' || new Date(invitationData.expires_at) < new Date()) {
                    setError('This invitation has expired or has already been accepted.');
                    setLoading(false);
                    return;
                }

                console.log('Successfully loaded invitation:', invitationData);

                // Check if user is signed in
                const { data: sessionData } = await supabase.auth.getSession();
                setIsSignedIn(!!sessionData.session?.user);

                // If the client has an email in the system, pre-fill it
                const clientData = invitationData.client;
                if (clientData && typeof clientData === 'object' && 'email' in clientData) {
                    const clientEmail = clientData.email;
                    if (typeof clientEmail === 'string') {
                        setEmail(clientEmail);
                    }
                }

                setInvitationDetails(invitationData);
                setIsValid(true);
                setLoading(false);

            } catch (err) {
                console.error('Error processing invitation:', err);
                setError('An unexpected error occurred. Please try again later.');
                setLoading(false);
            }
        }

        checkInvitation();
    }, [token]);

    const handleAcceptInvitation = async () => {
        if (!token) return;

        setIsAccepting(true);
        setError(null); // Clear previous errors
        let currentUserId: string | undefined = undefined; // Variable to hold the user ID

        try {
            const cleanToken = token.includes('eq.')
                ? token.split('eq.')[1]
                : token.replace(/[^a-zA-Z0-9-]/g, '');

            console.log('Accepting invitation with token:', cleanToken);

            if (!isSignedIn) {
                console.log(`Attempting to sign up user: ${email}`);
                let authResponse = await supabase.auth.signUp({
                    email,
                    password,
                    options: {
                        emailRedirectTo: window.location.href
                    }
                });

                let sessionUser = authResponse.data.user;
                let authOperationError = authResponse.error;

                if (authOperationError) {
                    console.warn('Supabase sign-up error:', authOperationError, 'Attempting sign-in...');
                    authResponse = await supabase.auth.signInWithPassword({
                        email,
                        password
                    });
                    sessionUser = authResponse.data.user;
                    authOperationError = authResponse.error;

                    if (authOperationError) {
                        console.error('Supabase sign-in error:', authOperationError);
                        let errorMessage = authOperationError.message || 'Invalid login credentials. Please check your email and password.';
                        if (authOperationError.message.toLowerCase().includes('invalid login credentials')) {
                            errorMessage = 'Invalid email or password. Please try again.';
                        } else if (authOperationError.message.toLowerCase().includes('user not found')) {
                            errorMessage = 'No account found with this email. Please sign up first.';
                        }
                        throw new Error(errorMessage);
                    }
                    console.log(`Successfully signed in existing user: ${email}`);
                } else {
                    console.log(`Successfully signed up new user: ${email}`);
                }

                if (!sessionUser || !sessionUser.id) {
                    console.error('User object or ID not found in auth response after sign-up/sign-in.', authResponse);
                    throw new Error('Failed to establish user session after authentication.');
                }

                currentUserId = sessionUser.id;
                setIsSignedIn(true);

            } else {
                const { data: existingSessionData, error: existingSessionError } = await supabase.auth.getSession();
                if (existingSessionError || !existingSessionData.session?.user?.id) {
                    console.error('Error fetching session for already signed-in user:', existingSessionError);
                    throw new Error('Could not get user ID for already signed-in user. Please log in again.');
                }
                currentUserId = existingSessionData.session.user.id;
            }

            if (!currentUserId) {
                throw new Error('User ID could not be determined.');
            }

            const userIdToUse = currentUserId; // Ensure it's non-nullable for the RPC call
            console.log(`Proceeding to accept invitation for user ID: ${userIdToUse}`);

            // The previous debugging step was removed as it was querying public.users incorrectly.
            // We will assume userIdToUse from auth is correct and rely on the database's FK constraint.

            // Introduce a small delay to potentially allow the auth.users record 
            // to become fully visible/committed before the RPC call that relies on it.
            console.log('Introducing a 1-second delay before RPC call...');
            await new Promise(resolve => setTimeout(resolve, 1000)); // Wait 1 second
            console.log('Delay finished. Proceeding with RPC call.');

            const { data: rpcResponseData, error: rpcError } = await supabase.rpc('accept_client_invitation', {
                invitation_token: cleanToken,
                p_user_id: userIdToUse
            });

            if (rpcError) {
                console.error('RPC accept_client_invitation error:', rpcError);
                throw new Error(rpcError?.message || 'Failed to process invitation due to RPC error.');
            }

            if (rpcResponseData === 'SUCCESS') {
                console.log('Invitation accepted successfully for project:', projectId, 'User ID:', userIdToUse);

                // Fetch the user's profile to check has_set_password
                const { data: profileData, error: profileError } = await supabase
                    .from('profiles')
                    .select('has_set_password, user_type') // Also get user_type for safety
                    .eq('id', userIdToUse)
                    .single();

                if (profileError) {
                    console.error('Error fetching profile after invitation acceptance:', profileError);
                    // Fallback: proceed to project/dashboard, user might be prompted for password later or on next login
                    if (projectId) {
                        navigate(`/projects/${projectId}?invited=1`);
                    } else {
                        navigate('/dashboard');
                    }
                    return; // Exit early
                }

                const actualProjectId = invitationDetails?.project?.id || projectId;
                const projectRedirectUrl = actualProjectId ? `/projects/${actualProjectId}?invited=1` : '/dashboard';

                if (profileData && profileData.user_type === 'client' && profileData.has_set_password === false) {
                    console.log('Client has not set password, redirecting to set initial password page.');
                    navigate(`/set-initial-password?redirectTo=${encodeURIComponent(projectRedirectUrl)}`);
                } else {
                    // If has_set_password is true, or not a client (should not happen here), or profile not found (error logged)
                    console.log('Client has set password or is not a client, redirecting to project/dashboard.');
                    navigate(projectRedirectUrl);
                }

            } else {
                console.error('Invitation acceptance failed with status:', rpcResponseData);
                if (rpcResponseData === 'ERROR_AUTH_USER_NOT_FOUND' || rpcResponseData === 'ERROR_AUTH_USER_NOT_FOUND_AFTER_RETRIES') {
                    throw new Error('Failed to accept invitation: Your new user account could not be fully verified in time. Please try accepting the invitation again in a moment.');
                } else if (rpcResponseData === 'ERROR_INVALID_INVITATION') {
                    throw new Error('Failed to accept invitation: The invitation is invalid, expired, or already used.');
                } else {
                    throw new Error('Failed to accept invitation. It may have expired or been revoked.');
                }
            }
        } catch (err: any) {
            console.error('Full error in handleAcceptInvitation:', err);
            setError(err.message || 'An error occurred while accepting the invitation');
            setIsAccepting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="max-w-md w-full space-y-8 p-6 bg-white rounded-xl shadow-lg">
                    <div className="flex flex-col items-center">
                        <h1 className="text-xl font-bold text-blue-600">ChatMRR</h1>
                        <h2 className="mt-6 text-center text-xl font-bold text-gray-900">Loading invitation...</h2>
                        <Loader2 className="w-8 h-8 text-blue-500 animate-spin mt-4" />
                    </div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="max-w-md w-full space-y-8 p-6 bg-white rounded-xl shadow-lg">
                    <div className="flex flex-col items-center">
                        <h1 className="text-xl font-bold text-blue-600">ChatMRR</h1>
                        <div className="mt-6 text-center">
                            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-2" />
                            <h2 className="text-xl font-bold text-gray-900">Invitation Error</h2>
                            <p className="mt-2 text-gray-600">{error}</p>

                            <div className="mt-6 flex flex-col gap-3">
                                <Button
                                    onClick={() => navigate('/')}
                                    className="w-full"
                                >
                                    Go to Homepage
                                </Button>

                                <div className="text-sm text-gray-500 mt-2">
                                    If you believe this is an error, please contact the person who invited you
                                    or <button
                                        className="text-blue-500 underline"
                                        onClick={() => window.location.reload()}
                                    >
                                        try again
                                    </button>.
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="max-w-md w-full space-y-8 p-6 bg-white rounded-xl shadow-lg">
                <div className="flex flex-col items-center">
                    <h1 className="text-xl font-bold text-blue-600">GummyBook</h1>
                    <h2 className="mt-6 text-center text-2xl font-bold text-gray-900">Project Invitation</h2>
                    <div className="mt-4 text-center">
                        <div className="flex items-center justify-center mb-4">
                            <MailCheck className="w-6 h-6 text-blue-500 mr-2" />
                            <p className="text-gray-700 font-medium">
                                You've been invited to access a project
                            </p>
                        </div>

                        {invitationDetails && (
                            <div className="bg-gray-50 p-4 rounded-md mb-6">
                                <h3 className="font-bold text-lg mb-2">
                                    {invitationDetails.project?.project_name || 'Project'}
                                </h3>
                                {invitationDetails.project?.client_name && (
                                    <p className="text-sm text-gray-600 mb-1">Client: {invitationDetails.project.client_name}</p>
                                )}
                                {invitationDetails.project?.stage && (
                                    <p className="text-sm text-gray-600">Stage: {invitationDetails.project.stage}</p>
                                )}
                            </div>
                        )}

                        {!isSignedIn ? (
                            <div className="space-y-4 mt-4">
                                <p className="text-sm text-gray-600 mb-4">
                                    Please sign in or create an account to access this project:
                                </p>

                                <div className="flex flex-col space-y-4">
                                    <div>
                                        <label htmlFor="email" className="sr-only">Email</label>
                                        <input
                                            id="email"
                                            name="email"
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                                            placeholder="Email address"
                                        />
                                    </div>
                                    <div>
                                        <label htmlFor="password" className="sr-only">Password</label>
                                        <input
                                            id="password"
                                            name="password"
                                            type="password"
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className="appearance-none rounded-md relative block w-full px-3 py-2 border border-gray-300 placeholder-gray-500 text-gray-900 focus:outline-none focus:ring-blue-500 focus:border-blue-500 focus:z-10 sm:text-sm"
                                            placeholder="Password"
                                        />
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <p className="text-sm text-gray-600 mb-4">
                                You are signed in and ready to access this project.
                            </p>
                        )}

                        <div className="mt-6">
                            <Button
                                onClick={handleAcceptInvitation}
                                className={`w-full ${isAccepting || (!isSignedIn && (!email || !password)) ? 'opacity-50 cursor-not-allowed' : ''}`}
                                disabled={isAccepting || (!isSignedIn && (!email || !password))}
                            >
                                {isAccepting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <Lock className="w-4 h-4 mr-2" />
                                        {isSignedIn ? 'Access Project' : 'Sign in & Access Project'}
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default InvitationPage; 