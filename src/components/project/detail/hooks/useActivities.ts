import { useState, useEffect } from 'react';
import { getProjectActivities, addProjectComment, recordProjectEvent } from '../../../../lib/activityService';
import { ProjectActivity } from '../../../../types/project';

export const useActivities = (projectId: string | undefined) => {
    const [activities, setActivities] = useState<ProjectActivity[]>([]);
    const [activitiesLoading, setActivitiesLoading] = useState(false);
    const [activitiesError, setActivitiesError] = useState<string | null>(null);
    const [comment, setComment] = useState('');
    const [addingComment, setAddingComment] = useState(false);
    const [showCommentInput, setShowCommentInput] = useState(false);

    useEffect(() => {
        // This will run on first load when project is loaded
        if (projectId) {
            loadActivities();
        }
    }, [projectId]);

    const loadActivities = async () => {
        if (!projectId) return;

        setActivitiesLoading(true);
        setActivitiesError(null);

        try {
            const { data, error } = await getProjectActivities(projectId);

            if (error) {
                throw new Error(`Error loading activities: ${error.message}`);
            }

            setActivities(data || []);
        } catch (err) {
            console.error('Error loading activities:', err);
            setActivitiesError(err instanceof Error ? err.message : 'Failed to load activities');
        } finally {
            setActivitiesLoading(false);
        }
    };

    const handleAddComment = async () => {
        if (!projectId || !comment.trim()) return;

        setAddingComment(true);

        try {
            const { success, error } = await addProjectComment(projectId, comment);

            if (!success) {
                throw new Error(error?.message || 'Failed to add comment');
            }

            // Reset the comment field and refresh activities
            setComment('');
            setShowCommentInput(false);
            loadActivities();
        } catch (err) {
            console.error('Error adding comment:', err);
            alert('Failed to add comment. Please try again.');
        } finally {
            setAddingComment(false);
        }
    };

    const logFileUpload = (fileName: string, fileId: string) => {
        if (projectId) {
            recordProjectEvent(
                projectId,
                'file_uploaded',
                `File uploaded: ${fileName}`,
                {
                    entity_id: fileId,
                    entity_name: fileName,
                    entity_type: 'file'
                }
            );
            loadActivities(); // Refresh the activities list
        }
    };

    return {
        activities,
        activitiesLoading,
        activitiesError,
        comment,
        setComment,
        addingComment,
        showCommentInput,
        setShowCommentInput,
        loadActivities,
        handleAddComment,
        logFileUpload
    };
}; 