import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import Spinner from '../common/Spinner';
import { motion } from 'framer-motion';

const SetInitialPasswordPage: React.FC = () => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const [redirectTo, setRedirectTo] = useState<string | null>(null);

    useEffect(() => {
        const redirectUrl = searchParams.get('redirectTo');
        if (redirectUrl) {
            setRedirectTo(decodeURIComponent(redirectUrl));
        } else {
            // Fallback if no redirectTo is provided, though it's expected
            setRedirectTo('/dashboard');
            console.warn('SetInitialPasswordPage: No redirectTo query param found. Defaulting to /dashboard.');
        }

        // Check if user is actually logged in, otherwise this page makes no sense
        const checkSession = async () => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
                navigate('/login'); // Or to an error page
            }
        };
        checkSession();

    }, [searchParams, navigate]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccessMessage(null);

        if (password.length < 6) {
            setError('Password must be at least 6 characters long.');
            return;
        }
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        setIsLoading(true);

        try {
            // 1. Update the user's password in Supabase Auth
            const { error: updateUserError } = await supabase.auth.updateUser({
                password: password,
            });

            if (updateUserError) {
                throw new Error(`Failed to update password: ${updateUserError.message}`);
            }

            // 2. Call RPC to mark password as set in profiles table
            const { error: rpcError } = await supabase.rpc('mark_password_as_set');

            if (rpcError) {
                // Log this error, but it's not critical enough to stop the user from proceeding
                // if password update was successful. They might just be prompted again.
                console.error('Error calling mark_password_as_set RPC:', rpcError);
                // setError('Could not finalize profile update, but password was set. Please try logging in.');
            }

            setSuccessMessage('Password set successfully! Redirecting...');

            // Redirect after a short delay
            setTimeout(() => {
                if (redirectTo) {
                    navigate(redirectTo);
                } else {
                    navigate('/dashboard'); // Fallback
                }
            }, 2000);

        } catch (err) {
            setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gray-50">
            <motion.div
                className="w-full max-w-md p-8 space-y-6 bg-white shadow-xl rounded-lg"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
            >
                <div className="text-center">
                    <h1 className="text-3xl font-bold text-gray-800">Set Your Password</h1>
                    <p className="mt-2 text-gray-600">Please choose a secure password for your account.</p>
                </div>

                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-md text-sm">
                        {error}
                    </div>
                )}
                {successMessage && (
                    <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-md text-sm">
                        {successMessage}
                    </div>
                )}

                {!successMessage && (
                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                New Password
                            </label>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="new-password"
                                required
                                className="mt-1 block w-full px-4 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={isLoading}
                            />
                        </div>

                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                                Confirm New Password
                            </label>
                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                type="password"
                                autoComplete="new-password"
                                required
                                className="mt-1 block w-full px-4 py-3 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={isLoading}
                            />
                        </div>

                        <div>
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
                            >
                                {isLoading ? <Spinner size="h-5 w-5" /> : 'Set Password & Continue'}
                            </button>
                        </div>
                    </form>
                )}
            </motion.div>
        </div>
    );
};

export default SetInitialPasswordPage; 