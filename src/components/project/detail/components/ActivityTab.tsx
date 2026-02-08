import React, { useState, useEffect } from 'react';
import { ProjectActivity } from '../../../../types/project';
import { User } from '../../../../types';
import Spinner from '../../../common/Spinner';
import Button from '../../../common/Button';
import { supabase } from '../../../../lib/supabase';
import {
    MessageCircle,
    Plus,
    Upload,
    FileText,
    UserPlus,
    UserMinus,
    Edit3,
    StickyNote
} from 'lucide-react';
import Avatar from '../../../common/Avatar';

interface ActivityTabProps {
    projectName: string;
    activities: ProjectActivity[];
    activitiesLoading: boolean;
    activitiesError: string | null;
    comment: string;
    setComment: (comment: string) => void;
    addingComment: boolean;
    showCommentInput: boolean;
    setShowCommentInput: (show: boolean) => void;
    handleAddComment: () => Promise<void>;
    currentUser: User | null;
}

const ActivityTab: React.FC<ActivityTabProps> = ({
    projectName,
    activities,
    activitiesLoading,
    activitiesError,
    comment,
    setComment,
    addingComment,
    showCommentInput,
    setShowCommentInput,
    handleAddComment,
    currentUser
}) => {
    const [avatarSignedUrl, setAvatarSignedUrl] = useState<string | undefined>(undefined);

    useEffect(() => {
        const loadAvatarSignedUrl = async () => {
            if (currentUser?.avatarUrl && !currentUser.avatarUrl.startsWith('http')) {
                try {
                    const { data } = await supabase.storage
                        .from('avatars')
                        .createSignedUrl(currentUser.avatarUrl, 3600);

                    if (data?.signedUrl) {
                        setAvatarSignedUrl(data.signedUrl);
                    }
                } catch (error) {
                    console.error("ActivityTab: Error creating signed URL:", error);
                }
            } else if (currentUser?.avatarUrl?.startsWith('http')) {
                setAvatarSignedUrl(currentUser.avatarUrl);
            }
        };

        loadAvatarSignedUrl();
    }, [currentUser?.avatarUrl]);

    const getInitials = (name?: string, email?: string) => {
        if (name) {
            const parts = name.split(' ');
            if (parts.length > 1) {
                return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
            }
            return name.substring(0, 2).toUpperCase();
        }
        if (email) {
            return email.substring(0, 2).toUpperCase();
        }
        if (projectName) {
            return projectName.slice(0, 2).toUpperCase();
        }
        return 'U';
    };

    const currentAvatarDisplayUrl = avatarSignedUrl || currentUser?.avatarUrl;

    console.log('ActivityTab: Current user data:', {
        hasUser: !!currentUser,
        avatarUrl: currentUser?.avatarUrl,
        displayName: currentUser?.displayName,
        email: currentUser?.email
    });

    return (
        <div className="bg-white rounded-lg shadow overflow-hidden">
            {/* Activity section header */}
            <div className="border-b border-gray-200">
                <div className="px-6 py-4">
                    <h2 className="text-lg font-semibold text-gray-800">Activity</h2>
                </div>
            </div>

            {/* Activity input area */}
            <div className="p-4 border-b border-gray-200">
                {showCommentInput ? (
                    <div className="flex flex-col">
                        <div className="flex items-center mb-2">
                            <Avatar
                                avatarUrl={currentUser?.avatarUrl}
                                displayName={currentUser?.displayName}
                                email={currentUser?.email}
                                size="sm"
                            />
                            <div className="ml-3 text-sm font-medium">Add a comment</div>
                        </div>
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            className="w-full p-3 border border-gray-300 rounded mb-3 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="Type your comment here..."
                            rows={3}
                        />
                        <div className="flex justify-end space-x-3">
                            <button
                                onClick={() => setShowCommentInput(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                            >
                                Cancel
                            </button>
                            <Button
                                onClick={handleAddComment}
                                disabled={!comment.trim() || addingComment}
                                variant="primary"
                            >
                                {addingComment ? (
                                    <>
                                        <Spinner size="h-5 w-5" />
                                        <span className="ml-2">Adding...</span>
                                    </>
                                ) : 'Add Comment'}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center">
                        <Avatar
                            avatarUrl={currentUser?.avatarUrl}
                            displayName={currentUser?.displayName}
                            email={currentUser?.email}
                            size="sm"
                        />
                        <div
                            className="ml-3 flex-grow relative border border-gray-300 rounded-lg bg-white hover:bg-gray-50 cursor-pointer px-4 py-2 text-gray-500"
                            onClick={() => setShowCommentInput(true)}
                        >
                            Add a comment...
                        </div>
                    </div>
                )}
            </div>

            {/* Recent activity list */}
            <div className="px-6 py-4">
                <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider mb-4">Recent Activity</h3>

                {activitiesLoading ? (
                    <div className="text-center py-6 flex flex-col items-center">
                        <Spinner size="h-8 w-8" />
                        <p className="mt-2 text-gray-500">Loading activities...</p>
                    </div>
                ) : activitiesError ? (
                    <div className="text-center py-6 text-red-500">{activitiesError}</div>
                ) : activities.length === 0 ? (
                    <div className="text-center py-6">
                        <p className="text-gray-500">No activities recorded yet.</p>
                        <p className="text-sm text-gray-400 mt-1">Activities will appear here as you work on this project.</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {activities.map((activity) => (
                            <div key={activity.id} className="flex">
                                <div className="flex-shrink-0">
                                    <div className={`rounded-full w-10 h-10 flex items-center justify-center ${activity.activity_type === 'comment_added' ? 'bg-blue-100' :
                                        activity.activity_type === 'project_created' ? 'bg-green-100' :
                                            activity.activity_type === 'file_uploaded' ? 'bg-purple-100' :
                                                activity.activity_type === 'participant_added' ? 'bg-yellow-100' :
                                                    activity.activity_type === 'participant_removed' ? 'bg-red-100' :
                                                        activity.activity_type === 'contract_created' ? 'bg-indigo-100' : 'bg-gray-100'
                                        }`}>
                                        {activity.activity_type === 'comment_added' && (
                                            <MessageCircle className="w-5 h-5 text-blue-600" />
                                        )}
                                        {activity.activity_type === 'project_created' && (
                                            <Plus className="w-5 h-5 text-green-600" />
                                        )}
                                        {activity.activity_type === 'file_uploaded' && (
                                            <Upload className="w-5 h-5 text-purple-600" />
                                        )}
                                        {activity.activity_type === 'contract_created' && (
                                            <FileText className="w-5 h-5 text-indigo-600" />
                                        )}
                                        {activity.activity_type === 'participant_added' && (
                                            <UserPlus className="w-5 h-5 text-yellow-600" />
                                        )}
                                        {activity.activity_type === 'participant_removed' && (
                                            <UserMinus className="w-5 h-5 text-red-600" />
                                        )}
                                        {activity.activity_type === 'project_updated' && (
                                            <Edit3 className="w-5 h-5 text-gray-600" />
                                        )}
                                        {activity.activity_type === 'note_added' && (
                                            <StickyNote className="w-5 h-5 text-blue-600" />
                                        )}
                                    </div>
                                </div>
                                <div className="ml-4 flex-grow">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <span className="font-medium">You</span>
                                            <span className="text-gray-600"> {activity.description}</span>
                                        </div>
                                        <div className="text-sm text-gray-500">
                                            {new Date(activity.created_at).toLocaleDateString('en-US', {
                                                weekday: 'short',
                                                month: 'short',
                                                day: 'numeric',
                                                year: 'numeric'
                                            })}
                                        </div>
                                    </div>
                                    {activity.is_private && (
                                        <p className="text-sm text-gray-500 mt-1">Only visible to you</p>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Info message about commenting */}
            <div className="px-6 py-4 bg-gray-50 text-center text-sm text-gray-500">
                <p>You can add comments directly on this project</p>
            </div>
        </div>
    );
};

export default ActivityTab; 