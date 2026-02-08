import { useState, useEffect } from 'react';
import { getProjectParticipants, removeProjectParticipant } from '../../../../lib/participantService';
import { recordProjectEvent } from '../../../../lib/activityService';
import { ProjectParticipant } from '../../../../types/project';

export const useParticipants = (projectId: string | undefined) => {
    const [participants, setParticipants] = useState<ProjectParticipant[]>([]);
    const [participantsLoading, setParticipantsLoading] = useState(false);
    const [participantsError, setParticipantsError] = useState<string | null>(null);
    const [isParticipantModalOpen, setIsParticipantModalOpen] = useState(false);
    const [showWelcomeModal, setShowWelcomeModal] = useState(false);

    // Load participants when project is loaded
    useEffect(() => {
        if (projectId) {
            loadParticipants();
        }
    }, [projectId]);

    const loadParticipants = async () => {
        if (!projectId) return;

        setParticipantsLoading(true);
        setParticipantsError(null);

        try {
            const { data, error } = await getProjectParticipants(projectId);

            if (error) {
                throw new Error(`Error loading participants: ${error.message}`);
            }

            setParticipants(data || []);
        } catch (err) {
            console.error('Error loading participants:', err);
            setParticipantsError(err instanceof Error ? err.message : 'Failed to load participants');
        } finally {
            setParticipantsLoading(false);
        }
    };

    const handleRemoveParticipant = async (participantId: string, participantName: string) => {
        try {
            const { success, error } = await removeProjectParticipant(participantId);

            if (!success) {
                throw new Error(error?.message || 'Failed to remove participant');
            }

            // Record the activity
            if (projectId) {
                await recordProjectEvent(
                    projectId,
                    'participant_removed',
                    `Removed participant: ${participantName}`,
                    {
                        entity_id: participantId,
                        entity_name: participantName,
                        entity_type: 'participant'
                    }
                );
            }

            // Reload participants
            loadParticipants();
            return true;
        } catch (err) {
            console.error('Error removing participant:', err);
            return false;
        }
    };

    return {
        participants,
        participantsLoading,
        participantsError,
        isParticipantModalOpen,
        setIsParticipantModalOpen,
        showWelcomeModal,
        setShowWelcomeModal,
        loadParticipants,
        handleRemoveParticipant
    };
}; 