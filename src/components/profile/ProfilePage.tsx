import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase'; // Adjust path as needed
import { User } from '../../types'; // Adjust path as needed
import { useNavigate, Link } from 'react-router-dom';
import SuccessDialog from '../common/SuccessDialog'; // Import the new dialog

const ProfilePage = () => {
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Form state
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [avatarUrl, setAvatarUrl] = useState(''); // Used for current display/preview
    const [website, setWebsite] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Store initial values to compare for changes
    const [initialFullName, setInitialFullName] = useState('');
    const [initialWebsite, setInitialWebsite] = useState('');
    const [initialAvatarUrl, setInitialAvatarUrl] = useState('');
    const [showSuccessDialog, setShowSuccessDialog] = useState(false);

    // Password update state
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPasswordSection, setShowPasswordSection] = useState(false);
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
    const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

    // Helper function to ensure avatar URL is properly formed
    const getAvatarUrl = (url?: string): string | undefined => {
        if (!url) return undefined;

        // If it's a data URL (for previews) or a full HTTP/HTTPS URL, return it directly
        if (url.startsWith('data:') || url.startsWith('http')) {
            return url;
        }

        // Otherwise, assume it's a file path and construct the signed URL for Supabase storage
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
        if (!supabaseUrl) {
            console.warn('Missing VITE_SUPABASE_URL env variable for avatar construction');
            // Fallback to undefined if we can't construct a proper URL,
            // this will cause the alt text or initials span to show.
            return undefined;
        }

        // This part is for when 'url' is a relative path in Supabase storage (e.g., 'userid/filename.png')
        try {
            return `${supabaseUrl}/storage/v1/object/sign/avatars/${url}?token=public-read-only`;
        } catch (e) {
            console.error('Error constructing signed avatar URL:', e);
            return undefined; // Fallback on error
        }
    };

    // New state for file upload
    const [avatarFile, setAvatarFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);

    const navigate = useNavigate();

    // Add a way to get a signed URL directly from Supabase
    const loadAvatarSignedUrl = async (filePath: string) => {
        if (!filePath) return;

        try {
            const { data } = await supabase.storage
                .from('avatars')
                .createSignedUrl(filePath, 60); // 60 seconds expiry for test

            if (data?.signedUrl) {
                console.log("Successfully generated signed URL:", data.signedUrl);
                return data.signedUrl;
            }
        } catch (error) {
            console.error("Error creating signed URL:", error);
        }
        return undefined;
    };

    useEffect(() => {
        // If we have a user with an avatarUrl that's not a full URL, try to get a signed URL
        if (user?.avatarUrl && !user.avatarUrl.startsWith('http')) {
            console.log("Loading signed URL for:", user.avatarUrl);
            loadAvatarSignedUrl(user.avatarUrl).then(signedUrl => {
                if (signedUrl) {
                    // Just update the display URL, not the stored path
                    setAvatarUrl(signedUrl);
                }
            });
        }
    }, [user]);

    useEffect(() => {
        const fetchUserProfile = async () => {
            setLoading(true);
            const { data: { session }, error: sessionError } = await supabase.auth.getSession();

            if (sessionError || !session) {
                console.error('Error fetching session or no session:', sessionError);
                setError('Could not load user session. Please log in again.');
                setLoading(false);
                navigate('/login');
                return;
            }

            if (session.user) {
                const { data: profileData, error: profileError } = await supabase
                    .from('profiles')
                    .select('full_name, email, avatar_url, website')
                    .eq('id', session.user.id)
                    .single();

                if (profileError && profileError.code !== 'PGRST116') {
                    console.error('Error fetching profile:', profileError);
                    setError('Could not load your profile data.');
                } else if (profileData) {
                    const fetchedUser = {
                        id: session.user.id,
                        email: profileData.email || session.user.email || '',
                        displayName: profileData.full_name || session.user.user_metadata?.full_name,
                        avatarUrl: profileData.avatar_url, // Store fetched avatar_url
                        website: profileData.website,
                        app_metadata: session.user.app_metadata || {},
                        user_metadata: session.user.user_metadata || {},
                        aud: session.user.aud || '',
                        created_at: session.user.created_at || '',
                    };
                    setUser(fetchedUser);
                    setFullName(profileData.full_name || '');
                    setEmail(profileData.email || session.user.email || '');
                    setAvatarUrl(profileData.avatar_url || ''); // Set for display
                    setWebsite(profileData.website || '');

                    // Store initial values
                    setInitialFullName(profileData.full_name || '');
                    setInitialWebsite(profileData.website || '');
                    setInitialAvatarUrl(profileData.avatar_url || '');

                } else {
                    const authUserOnly = {
                        id: session.user.id,
                        email: session.user.email || '',
                        displayName: session.user.user_metadata?.full_name,
                        app_metadata: session.user.app_metadata || {},
                        user_metadata: session.user.user_metadata || {},
                        aud: session.user.aud || '',
                        created_at: session.user.created_at || '',
                    };
                    setUser(authUserOnly);
                    setEmail(session.user.email || '');
                    setFullName(session.user.user_metadata?.full_name || '');
                    setAvatarUrl(''); // No profile, so no avatar_url from DB
                    setWebsite('');

                    // Store initial values (empty or from auth if available)
                    setInitialFullName(session.user.user_metadata?.full_name || '');
                    setInitialWebsite('');
                    setInitialAvatarUrl('');
                }
            } else {
                setError('No user found in session.');
                navigate('/login');
            }
            setLoading(false);
        };

        fetchUserProfile();
    }, [navigate]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files && event.target.files[0]) {
            const file = event.target.files[0];
            if (file.size > 5 * 1024 * 1024) { // 5MB limit
                setError('File is too large. Maximum size is 5MB.');
                setAvatarFile(null);
                event.target.value = ''; // Clear the input
                return;
            }
            setError(null); // Clear previous errors
            setAvatarFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarUrl(reader.result as string); // Update preview
            };
            reader.readAsDataURL(file);
        } else {
            setAvatarFile(null);
            // Revert to original avatar from DB if file is cleared
            setAvatarUrl(user?.avatarUrl || '');
        }
    };

    const handleProfileUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);

        if (!user) {
            setError('User not loaded.');
            setIsSubmitting(false);
            return;
        }

        let newPublicAvatarUrl = user.avatarUrl || ''; // Initialize with current avatar URL from user state

        if (avatarFile) {
            setUploading(true);
            const fileExt = avatarFile.name.split('.').pop();
            // Using user.id in path for organization, Date.now() for uniqueness
            const fileName = `${Date.now()}.${fileExt}`;
            const filePath = `${user.id}/${fileName}`;

            const { error: uploadError, data: uploadData } = await supabase.storage
                .from('avatars') // Make sure this bucket exists and has RLS policies!
                .upload(filePath, avatarFile, {
                    cacheControl: '3600',
                    upsert: false, // Set to false; we generate unique names
                });
            setUploading(false);

            if (uploadError) {
                console.error('Error uploading avatar:', uploadError);
                setError(`Failed to upload avatar: ${uploadError.message}`);
                setIsSubmitting(false);
                return;
            }

            // Get public URL for the new file
            const { data: urlData } = await supabase.storage
                .from('avatars')
                .createSignedUrl(filePath, 31536000); // 1 year expiry

            console.log('Generated Signed URL:', urlData?.signedUrl);
            console.log('File Path used for URL generation:', filePath);

            if (!urlData || !urlData.signedUrl) {
                console.error('Error getting signed URL for avatar', filePath);
                setError('Failed to get avatar URL after upload.');
                setIsSubmitting(false);
                return;
            }

            // Store just the path, not the URL
            newPublicAvatarUrl = filePath; // Just store the file path
            setAvatarFile(null); // Clear the file state after processing
        }

        try {
            const updates = {
                id: user.id,
                email: email, // Assuming email is not changed here or handled elsewhere
                full_name: fullName,
                avatar_url: newPublicAvatarUrl, // This will be the new storage URL or existing one
                website: website,
                updated_at: new Date().toISOString(),
            };

            const { error: updateError } = await supabase
                .from('profiles')
                .upsert(updates, { onConflict: 'id' });

            if (updateError) {
                throw updateError;
            }

            setUser(prevUser =>
                prevUser ? {
                    ...prevUser,
                    displayName: fullName,
                    avatarUrl: newPublicAvatarUrl, // Update user state with the final avatar URL
                    website
                } : null
            );
            setAvatarUrl(newPublicAvatarUrl); // Ensure display/preview URL is the saved one
            setShowSuccessDialog(true); // Show the success dialog

            // Update initial values to reflect the saved changes
            setInitialFullName(fullName);
            setInitialWebsite(website);
            setInitialAvatarUrl(newPublicAvatarUrl);
            setAvatarFile(null); // Clear selected file input as it has been processed

        } catch (err: any) {
            console.error('Error updating profile:', err);
            setError(`Failed to update profile: ${err.message}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Function to handle password update
    const handlePasswordUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setPasswordError(null);
        setPasswordSuccess(null);

        // Validate passwords
        if (newPassword.length < 6) {
            setPasswordError('Password must be at least 6 characters long');
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError('Passwords do not match');
            return;
        }

        setIsUpdatingPassword(true);

        try {
            const { error } = await supabase.auth.updateUser({
                password: newPassword
            });

            if (error) throw error;

            // Clear password fields
            setNewPassword('');
            setConfirmPassword('');
            setPasswordSuccess('Password updated successfully!');

            // Hide password section after successful update
            setTimeout(() => {
                setShowPasswordSection(false);
                setPasswordSuccess(null);
            }, 3000);

        } catch (err: any) {
            console.error('Error updating password:', err);
            setPasswordError(err.message || 'Failed to update password');
        } finally {
            setIsUpdatingPassword(false);
        }
    };

    if (loading) {
        return <div className="p-6"><p>Loading profile...</p></div>;
    }

    if (error) {
        return <div className="p-6 text-red-500"><p>Error: {error}</p></div>;
    }

    if (!user) {
        return <div className="p-6"><p>No user data found.</p></div>;
    }

    const hasProfileChanged =
        fullName !== initialFullName ||
        website !== initialWebsite ||
        (avatarFile !== null) || // A new file is selected
        // Check if avatarUrl (which might be a path) is different from initial, 
        // but only if no new file is staging (avatarFile is null).
        // This covers cases where user might clear a selected file and revert to an existing avatar that's different from initialAvatarUrl.
        // Or if initialAvatarUrl was empty and now user has one from DB.
        (avatarFile === null && avatarUrl !== initialAvatarUrl && user.avatarUrl !== initialAvatarUrl);

    // Add navigation links to account settings sections
    const renderAccountSettingsNavigation = () => {
        return (
            <div className="mb-8 border-b border-gray-200">
                <div className="flex space-x-8">
                    <Link 
                        to="/profile" 
                        className="border-b-2 border-indigo-500 text-indigo-600 pb-4 px-1 font-medium"
                    >
                        Profile
                    </Link>
                    <Link 
                        to="/subscription" 
                        className="text-gray-600 hover:text-gray-900 pb-4 px-1 font-medium"
                    >
                        Subscription
                    </Link>
                </div>
            </div>
        );
    };

    return (
        <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">Account Settings</h1>
                </div>

                {renderAccountSettingsNavigation()}

                <div className="bg-white shadow-xl rounded-lg overflow-hidden">
                    <div className="bg-gradient-to-r from-gray-800 to-black p-6 sm:p-8">
                        <div className="flex flex-col sm:flex-row items-center">
                            <div className="relative group">
                                <div className="w-32 h-32 rounded-full bg-gray-200 flex items-center justify-center text-gray-500 text-4xl font-semibold overflow-hidden border-4 border-white shadow-lg">
                                    {avatarUrl ? (
                                        <img src={getAvatarUrl(avatarUrl)} alt={fullName || 'User Avatar'} className="w-full h-full object-cover object-center" />
                                    ) : (
                                        <span>{fullName ? fullName.substring(0, 1).toUpperCase() : (email ? email.substring(0, 1).toUpperCase() : 'U')}</span>
                                    )}
                                </div>
                                <label htmlFor="avatarFile" className="absolute inset-0 rounded-full flex items-center justify-center bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 cursor-pointer">
                                    <div className="text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                        </svg>
                                    </div>
                                </label>
                            </div>

                            <div className="mt-6 sm:mt-0 sm:ml-6 text-center sm:text-left">
                                <h1 className="text-3xl font-bold text-white">{fullName || 'Your Profile'}</h1>
                                <p className="text-gray-300 mt-1">{email}</p>
                            </div>
                        </div>
                    </div>

                    <input
                        type="file"
                        name="avatarFile"
                        id="avatarFile"
                        onChange={handleFileChange}
                        accept="image/png, image/jpeg, image/gif"
                        className="hidden"
                        disabled={isSubmitting}
                    />

                    <form onSubmit={handleProfileUpdate} className="p-6 sm:p-8 space-y-6">
                        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                            <div>
                                <label htmlFor="fullName" className="block text-sm font-medium text-gray-700">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    name="fullName"
                                    id="fullName"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500 sm:text-sm"
                                    placeholder="Your full name"
                                />
                            </div>

                            <div>
                                <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                                    Email Address (read-only)
                                </label>
                                <input
                                    type="email"
                                    name="email"
                                    id="email"
                                    value={email}
                                    readOnly
                                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm bg-gray-50 text-gray-500 sm:text-sm"
                                />
                            </div>

                            <div className="sm:col-span-2">
                                <label htmlFor="website" className="block text-sm font-medium text-gray-700">
                                    Website (Optional)
                                </label>
                                <div className="mt-1 flex rounded-md shadow-sm">
                                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">
                                        https://
                                    </span>
                                    <input
                                        type="text"
                                        name="website"
                                        id="website"
                                        value={website.replace(/^https?:\/\//, '')}
                                        onChange={(e) => setWebsite(`https://${e.target.value}`.replace(/^https:\/\/https:\/\//, 'https://'))}
                                        className="flex-1 block w-full rounded-none rounded-r-md sm:text-sm border-gray-300 focus:ring-gray-500 focus:border-gray-500"
                                        placeholder="yourwebsite.com"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-50 p-4 rounded-md border border-gray-200">
                            <div className="flex items-center">
                                <div className="flex-shrink-0">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div className="ml-3 flex-1 md:flex md:justify-between">
                                    <p className="text-sm text-gray-700">
                                        {uploading
                                            ? <span>Uploading profile image...</span>
                                            : <span>Click on your profile picture to change it. Max size: 5MB.</span>
                                        }
                                    </p>
                                    {avatarFile && (
                                        <p className="mt-3 text-sm md:mt-0 md:ml-6">
                                            <span className="font-medium text-gray-900">{avatarFile.name}</span> selected
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        {error && <div className="rounded-md bg-red-50 p-4">
                            <div className="flex">
                                <div className="flex-shrink-0">
                                    <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                    </svg>
                                </div>
                                <div className="ml-3">
                                    <p className="text-sm text-red-700">{error}</p>
                                </div>
                            </div>
                        </div>}

                        <div className="pt-4">
                            <button
                                type="submit"
                                disabled={isSubmitting || !hasProfileChanged}
                                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-800 hover:bg-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 transition-colors duration-150"
                            >
                                {isSubmitting ? (
                                    <span className="flex items-center">
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Updating Profile...
                                    </span>
                                ) : 'Update Profile'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Password Update Section */}
                <div className="mt-6 bg-white shadow-xl rounded-lg overflow-hidden">
                    <div className="p-6 sm:p-8">
                        <div className="flex justify-between items-center">
                            <h2 className="text-xl font-bold text-gray-900">Password Settings</h2>
                            <button
                                type="button"
                                onClick={() => setShowPasswordSection(!showPasswordSection)}
                                className="text-sm font-medium text-gray-600 hover:text-black"
                            >
                                {showPasswordSection ? 'Cancel' : 'Change Password'}
                            </button>
                        </div>

                        {!showPasswordSection && (
                            <p className="mt-2 text-sm text-gray-600">
                                Your password is securely stored. Click "Change Password" to update it.
                            </p>
                        )}

                        {showPasswordSection && (
                            <form onSubmit={handlePasswordUpdate} className="mt-4 space-y-4">
                                <div>
                                    <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">
                                        New Password
                                    </label>
                                    <input
                                        type="password"
                                        name="newPassword"
                                        id="newPassword"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500 sm:text-sm"
                                        placeholder="••••••••"
                                        disabled={isUpdatingPassword}
                                        required
                                        minLength={6}
                                    />
                                </div>

                                <div>
                                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">
                                        Confirm New Password
                                    </label>
                                    <input
                                        type="password"
                                        name="confirmPassword"
                                        id="confirmPassword"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-gray-500 focus:border-gray-500 sm:text-sm"
                                        placeholder="••••••••"
                                        disabled={isUpdatingPassword}
                                        required
                                    />
                                </div>

                                {passwordError && (
                                    <div className="rounded-md bg-red-50 p-4">
                                        <div className="flex">
                                            <div className="flex-shrink-0">
                                                <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                            <div className="ml-3">
                                                <p className="text-sm text-red-700">{passwordError}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {passwordSuccess && (
                                    <div className="rounded-md bg-green-50 p-4">
                                        <div className="flex">
                                            <div className="flex-shrink-0">
                                                <svg className="h-5 w-5 text-green-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                                </svg>
                                            </div>
                                            <div className="ml-3">
                                                <p className="text-sm text-green-700">{passwordSuccess}</p>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <button
                                        type="submit"
                                        disabled={isUpdatingPassword}
                                        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-gray-800 hover:bg-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 transition-colors duration-150"
                                    >
                                        {isUpdatingPassword ? (
                                            <span className="flex items-center">
                                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                Updating Password...
                                            </span>
                                        ) : 'Update Password'}
                                    </button>
                                </div>

                                <div className="text-xs text-gray-500 mt-2">
                                    <p>Password requirements:</p>
                                    <ul className="list-disc pl-5 mt-1 space-y-1">
                                        <li>Minimum 6 characters</li>
                                        <li>For stronger security, use a combination of letters, numbers, and special characters</li>
                                    </ul>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>

            <SuccessDialog
                isOpen={showSuccessDialog}
                onClose={() => setShowSuccessDialog(false)}
                title="Profile Updated"
                message="Your profile has been updated successfully!"
            />
        </div>
    );
};

export default ProfilePage; 