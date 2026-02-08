import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, X } from 'lucide-react';
import { DetailTab } from './types';
import { User } from '../../../types';
import { formatDate } from './utils';
import { useProjectData } from './hooks/useProjectData';
import { useParticipants } from './hooks/useParticipants';
import { useFiles } from './hooks/useFiles';
import { useActivities } from './hooks/useActivities';
import { useProjectAccess } from './hooks/useProjectAccess';
import { supabase } from '../../../lib/supabase';

// Components
import Spinner from '../../common/Spinner';
import ProjectFormModal from '../../ProjectFormModal';
import ParticipantFormModal from '../../ParticipantFormModal';
import TextButton from '../../common/TextButton';
import DetailTabContent from './components/DetailTab';
import ActivityTab from './components/ActivityTab';
import FilesTab from './components/FilesTab';
import PaymentsTab from './components/PaymentsTab';
import NotesTab from './components/NotesTab';
import Participants from './components/Participants';

interface DetailViewProps {
    projectId: string;
}

const DetailView: React.FC<DetailViewProps> = ({ projectId }) => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState<DetailTab>('details');
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [showDevNotice, setShowDevNotice] = useState(true);
    const [currentUser, setCurrentUser] = useState<User | null>(null);

    // Access control hook
    const { hasAccess, accessLoading, accessError, userRole } = useProjectAccess(projectId);

    // Custom hooks
    const {
        project,
        loading,
        error,
        handleProjectUpdated,
        projectNotesList,
        loadingNotes,
        notesError: projectNotesError,
        showNewNotePopup,
        setShowNewNotePopup
    } = useProjectData(projectId);

    const {
        participants,
        participantsLoading,
        participantsError,
        isParticipantModalOpen,
        setIsParticipantModalOpen,
        loadParticipants,
        handleRemoveParticipant
    } = useParticipants(projectId);

    const {
        projectFiles,
        isLoadingFiles,
        fileError,
        copiedFileId,
        signingLinkCopyStatus,
        signingUrlMap,
        loadProjectFiles,
        copyFileUrl,
        fetchAndCopySigningUrl
    } = useFiles(projectId);

    const {
        activities,
        activitiesLoading,
        activitiesError,
        comment,
        setComment,
        addingComment,
        showCommentInput,
        setShowCommentInput,
        loadActivities,
        handleAddComment
    } = useActivities(projectId);

    // Check for tab parameter in URL
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const tabParam = urlParams.get('tab');

        if (tabParam) {
            // Check if the tab parameter is valid
            if (['activity', 'files', 'payments', 'notes', 'details'].includes(tabParam)) {
                setActiveTab(tabParam as DetailTab);
            }
        }
    }, []);

    // Load notice dismissal state from localStorage on mount
    useEffect(() => {
        const noticeDismissed = localStorage.getItem(`devNoticeDismissed_participants_${projectId}`);
        if (noticeDismissed === 'true') {
            setShowDevNotice(false);
        }
    }, [projectId]);

    const handleDismissDevNotice = () => {
        setShowDevNotice(false);
        localStorage.setItem(`devNoticeDismissed_participants_${projectId}`, 'true');
    };

    // Added: Fetch current user
    useEffect(() => {
        const fetchCurrentUser = async () => {
            try {
                const { data: { user }, error } = await supabase.auth.getUser();
                if (error) {
                    console.error("DetailView: Error fetching current user:", error);
                    setCurrentUser(null);
                } else {
                    if (user) {
                        // Log user metadata for debugging
                        console.log("DetailView: User metadata:", {
                            metadata: user.user_metadata,
                            identities: user.identities,
                            hasGoogleAuth: user.app_metadata?.provider === 'google'
                        });

                        // First, try to get avatar from profiles table (same as dashboard)
                        let profileAvatarUrl: string | undefined;
                        try {
                            const { data: profileData, error: profileError } = await supabase
                                .from('profiles')
                                .select('avatar_url')
                                .eq('id', user.id)
                                .single();

                            if (profileError) {
                                console.warn("DetailView: Error fetching profile for avatar:", profileError.message);
                            } else if (profileData && profileData.avatar_url) {
                                console.log("DetailView: Found avatar_url in profiles table:", profileData.avatar_url);
                                profileAvatarUrl = profileData.avatar_url;
                            }
                        } catch (e) {
                            console.error("DetailView: Exception fetching profile:", e);
                        }

                        // Determine avatar URL with logging
                        let finalAvatarUrl: string | undefined = profileAvatarUrl;
                        
                        // If no profile avatar, check other sources
                        if (!finalAvatarUrl) {
                            if (user.user_metadata?.avatar_url) {
                                console.log("DetailView: Using avatar from user_metadata.avatar_url");
                                finalAvatarUrl = user.user_metadata.avatar_url;
                            } else if (user.identities?.[0]?.identity_data?.picture) {
                                console.log("DetailView: Using Google profile picture as fallback");
                                finalAvatarUrl = user.identities[0].identity_data.picture;
                            } else {
                                console.log("DetailView: No avatar found in any location");
                            }
                        }

                        // Map Supabase user to our local User type
                        const appUser: User = {
                            id: user.id,
                            email: user.email || '',
                            displayName: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
                            avatarUrl: finalAvatarUrl,
                            app_metadata: user.app_metadata || {},
                            user_metadata: user.user_metadata || {},
                            aud: user.aud || '',
                            created_at: user.created_at || new Date().toISOString(),
                        };

                        console.log("DetailView: Final mapped user:", {
                            id: appUser.id,
                            email: appUser.email,
                            displayName: appUser.displayName,
                            avatarUrl: appUser.avatarUrl,
                            isCustomAvatar: !!profileAvatarUrl || !!user.user_metadata?.avatar_url,
                            provider: appUser.app_metadata?.provider
                        });

                        setCurrentUser(appUser);
                    } else {
                        console.log("DetailView: No user data returned from Supabase");
                        setCurrentUser(null);
                    }
                }
            } catch (e) {
                console.error("DetailView: Exception fetching current user:", e);
                setCurrentUser(null);
            }
        };

        fetchCurrentUser();
    }, []);

    // Add this before the return statement
    useEffect(() => {
        if (activeTab === 'activity' && currentUser) {
            console.log('DetailView: currentUser for ActivityTab:', {
                id: currentUser.id,
                email: currentUser.email,
                displayName: currentUser.displayName,
                avatarUrl: currentUser.avatarUrl
            });
        }
    }, [activeTab, currentUser]);

    // Loading state
    if (accessLoading || loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="flex flex-col items-center text-gray-600">
                    <Spinner size="h-10 w-10" />
                    <span className="mt-2">Loading project details...</span>
                </div>
            </div>
        );
    }

    // Access denied state
    if (!hasAccess) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="bg-white rounded-lg shadow p-6 text-center">
                    <h2 className="text-xl font-semibold text-red-600 mb-2">Access Denied</h2>
                    <p className="text-gray-700">You don't have permission to view this project.</p>
                    <button
                        onClick={() => navigate('/')}
                        className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                        Back to Home
                    </button>
                </div>
            </div>
        );
    }

    // Error state
    if (error || !project) {
        return (
            <div className="min-h-screen bg-gray-50 p-6">
                <div className="bg-white rounded-lg shadow p-6 text-center">
                    <h2 className="text-xl font-semibold text-red-600 mb-2">Error</h2>
                    <p className="text-gray-700">{error || 'Project not found'}</p>
                    <button
                        onClick={() => navigate('/projects')}
                        className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                        Back to Projects
                    </button>
                </div>
            </div>
        );
    }

    // Determine project date display
    const dateDisplay = project.start_date
        ? project.end_date
            ? `${formatDate(project.start_date)} - ${formatDate(project.end_date)}`
            : formatDate(project.start_date)
        : 'No date set';

    // Determine which tabs a client user can access
    const isClientUser = userRole === 'client';
    const clientAccessibleTabs: DetailTab[] = ['files', 'activity'];

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Header with hero image */}
            <div className="relative bg-gray-600 h-60">
                <div className="absolute inset-0 bg-gradient-to-r from-gray-800 to-transparent"></div>
                <div className="absolute top-0 left-0 p-6">
                    <button
                        onClick={() => navigate('/projects')}
                        className="text-white flex items-center"
                    >
                        <ArrowLeft className="w-5 h-5 mr-2" />
                        <span>PROJECTS</span>
                    </button>
                </div>
                <div className="absolute bottom-0 left-0 p-6 text-white">
                    <h1 className="text-3xl font-bold">{project.project_name}</h1>
                    <div className="flex items-center mt-2">
                        <span className="mr-2">{project.project_type}</span>
                        <span>•</span>
                        <span className="ml-2">{dateDisplay}</span>
                    </div>
                </div>
            </div>

            {/* Development Notice for Participants Feature - Conditionally Rendered & Dismissible */}
            {showDevNotice && !isClientUser && (
                <div className="container mx-auto px-6 mt-4">
                    <div className="bg-blue-100 border-l-4 border-blue-500 text-blue-700 p-4 rounded-md shadow-md relative" role="alert">
                        <div className="flex">
                            <div className="py-1"><Info className="h-6 w-6 text-blue-500 mr-3" /></div>
                            <div>
                                <p className="font-bold">Participants Feature Update</p>
                                <p className="text-sm">
                                    The ability to add and manage project participants is now available! As this is a new feature, it's currently in active development.
                                    Please <a href="mailto:support@chatmrr.com?subject=Project Participants Feedback" className="underline hover:text-blue-600">report any bugs or share your feedback</a> to help us improve.
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleDismissDevNotice}
                            className="absolute top-2 right-2 p-1 text-blue-500 hover:text-blue-700 hover:bg-blue-100 rounded-full transition-colors"
                            aria-label="Dismiss notice"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}

            {/* Participants Section - Only visible to project owners */}
            {!isClientUser && (
                <Participants
                    participants={participants}
                    participantsLoading={participantsLoading}
                    participantsError={participantsError}
                    onAddParticipant={() => setIsParticipantModalOpen(true)}
                    onRemoveParticipant={async (participantId, participantName) => {
                        const success = await handleRemoveParticipant(participantId, participantName);
                        if (success) {
                            // Also reload the project to refresh the client_name
                            handleProjectUpdated();
                            // Refresh activities
                            loadActivities();
                            return true;
                        }
                        return false;
                    }}
                />
            )}

            {/* Navigation Tabs */}
            <div className="border-b border-gray-200 bg-white">
                <div className="container mx-auto px-6">
                    <nav className="flex space-x-8">
                        {/* Only show tabs that clients are allowed to access if the user is a client */}
                        {(isClientUser ? clientAccessibleTabs : ['activity', 'files', 'payments', 'notes', 'details'])
                            .map((tabName) => (
                                <TextButton
                                    key={tabName}
                                    className={`py-4 px-1 border-b-2 ${activeTab === tabName
                                        ? 'border-black'
                                        : 'border-transparent text-gray-500 hover:border-gray-300'
                                        }`}
                                    onClick={() => setActiveTab(tabName as DetailTab)}
                                >
                                    {tabName.charAt(0).toUpperCase() + tabName.slice(1)}
                                </TextButton>
                            ))}
                    </nav>
                </div>
            </div>

            {/* Content Area */}
            <div className="container mx-auto px-6 py-8">
                {activeTab === 'details' && (
                    <DetailTabContent
                        project={project}
                        onEditProject={() => setIsEditModalOpen(true)}
                    />
                )}

                {activeTab === 'activity' && (
                    <ActivityTab
                        projectName={project.project_name}
                        activities={activities}
                        activitiesLoading={activitiesLoading}
                        activitiesError={activitiesError}
                        comment={comment}
                        setComment={setComment}
                        addingComment={addingComment}
                        showCommentInput={showCommentInput}
                        setShowCommentInput={setShowCommentInput}
                        handleAddComment={handleAddComment}
                        currentUser={currentUser}
                    />
                )}

                {activeTab === 'files' && (
                    <FilesTab
                        projectId={projectId}
                        projectFiles={projectFiles}
                        isLoadingFiles={isLoadingFiles}
                        fileError={fileError}
                        copiedFileId={copiedFileId}
                        signingLinkCopyStatus={signingLinkCopyStatus}
                        signingUrlMap={signingUrlMap}
                        copyFileUrl={copyFileUrl}
                        fetchAndCopySigningUrl={fetchAndCopySigningUrl}
                    />
                )}

                {activeTab === 'payments' && <PaymentsTab />}

                {activeTab === 'notes' && (
                    <NotesTab
                        projectId={project.id}
                        projectName={project.project_name}
                        projectNotesList={projectNotesList}
                        loadingNotes={loadingNotes}
                        notesError={projectNotesError}
                        showNewNotePopup={showNewNotePopup}
                        setShowNewNotePopup={setShowNewNotePopup}
                    />
                )}
            </div>

            <ProjectFormModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                project={project}
                onSuccess={handleProjectUpdated}
            />

            <ParticipantFormModal
                isOpen={isParticipantModalOpen}
                onClose={() => setIsParticipantModalOpen(false)}
                projectId={projectId}
                onSuccess={loadParticipants}
            />
        </div>
    );
};

export default DetailView; 