import React, { useState } from 'react';
import { ProjectParticipant } from '../../../../types/project';
import Spinner from '../../../common/Spinner';
import TextButton from '../../../common/TextButton';
import { Users, Plus, Trash, Mail, Check, Copy, Link } from 'lucide-react';
import { inviteClientToProject } from '../../../../lib/participantService';
import { copyInvitationLink, generateInvitationLink } from '../../../../lib/invitationService';
import { toast } from 'react-hot-toast';
import ConfirmDeleteDialog from '../../../common/ConfirmDeleteDialog';

interface ParticipantsProps {
    participants: ProjectParticipant[];
    participantsLoading: boolean;
    participantsError: string | null;
    onAddParticipant: () => void;
    onRemoveParticipant: (participantId: string, participantName: string) => Promise<boolean>;
}

const Participants: React.FC<ParticipantsProps> = ({
    participants,
    participantsLoading,
    participantsError,
    onAddParticipant,
    onRemoveParticipant
}) => {
    const [invitingParticipantId, setInvitingParticipantId] = useState<string | null>(null);
    const [invitedParticipantIds, setInvitedParticipantIds] = useState<string[]>([]);
    const [participantToDelete, setParticipantToDelete] = useState<{ id: string, name: string } | null>(null);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [participantInvitationTokens, setParticipantInvitationTokens] = useState<{ [participantId: string]: string }>({});

    const handleInviteParticipant = async (participant: ProjectParticipant) => {
        if (!participant.client || !participant.project_id) return;

        setInvitingParticipantId(participant.id);

        try {
            const { success, error, invitationToken } = await inviteClientToProject(
                participant.client.id,
                participant.project_id
            );

            if (success) {
                // Add this participant to the list of invited participants for UI feedback
                setInvitedParticipantIds(prev => [...prev, participant.id]);

                // If we got back an invitation token, store it for possible manual sharing
                if (invitationToken) {
                    setParticipantInvitationTokens(prev => ({
                        ...prev,
                        [participant.id]: invitationToken
                    }));
                }

                // Check if there was a partial success (invitation created but email failed)
                if (error) {
                    toast.success(`Invitation created for ${participant.client.full_name}`);
                    toast.error(error.message);
                } else {
                    toast.success(`Invitation sent to ${participant.client.full_name}`);
                }
            } else if (error) {
                // Handle specific error types
                if (error.message && error.message.includes('rate limit')) {
                    toast.error('Rate limit reached. Please try again in a few minutes.');
                } else if (error.message && error.message.includes('already sent an invitation')) {
                    toast.error('Already invited recently. Please wait before sending another invitation.');
                    // Still mark as invited for UI feedback
                    setInvitedParticipantIds(prev => [...prev, participant.id]);
                } else {
                    toast.error(`Failed to invite: ${error.message || 'Unknown error'}`);
                }
            }
        } catch (err) {
            console.error('Error inviting participant:', err);
            toast.error('Failed to send invitation');
        } finally {
            setInvitingParticipantId(null);
        }
    };

    const handleCopyInvitationLink = async (participant: ProjectParticipant) => {
        if (!participant.project_id || !participantInvitationTokens[participant.id]) return;

        try {
            const success = await copyInvitationLink(
                participant.project_id,
                participantInvitationTokens[participant.id]
            );

            if (success) {
                toast.success('Invitation link copied to clipboard');
            } else {
                toast.error('Failed to copy invitation link');
            }
        } catch (err) {
            console.error('Error copying invitation link:', err);
            toast.error('Failed to copy invitation link');
        }
    };

    const openDeleteConfirmation = (participant: ProjectParticipant) => {
        if (!participant.client) return;

        setParticipantToDelete({
            id: participant.id,
            name: participant.client.full_name
        });
        setIsDeleteDialogOpen(true);
    };

    const handleConfirmDelete = async () => {
        if (!participantToDelete) return;

        const { id, name } = participantToDelete;

        try {
            const success = await onRemoveParticipant(id, name);
            if (success) {
                toast.success(`Removed ${name} from the project`);
            }
        } catch (err) {
            toast.error('Failed to remove participant');
        } finally {
            setIsDeleteDialogOpen(false);
            setParticipantToDelete(null);
        }
    };

    const cancelDelete = () => {
        setIsDeleteDialogOpen(false);
        setParticipantToDelete(null);
    };

    return (
        <div className="bg-white border-b border-gray-200 py-4">
            <div className="container mx-auto px-6">
                <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center">
                        <Users className="w-4 h-4 text-gray-500 mr-1" />
                        <h3 className="text-sm font-medium text-gray-500">Participants</h3>
                    </div>
                    <TextButton
                        onClick={onAddParticipant}
                        className="flex items-center"
                    >
                        <Plus className="w-3 h-3 mr-1" />
                        Add
                    </TextButton>
                </div>

                {participantsLoading ? (
                    <div className="text-center py-2 text-gray-500 flex items-center justify-center">
                        <Spinner size="h-5 w-5" />
                        <span className="ml-2">Loading participants...</span>
                    </div>
                ) : participantsError ? (
                    <div className="text-center py-2 text-red-500">{participantsError}</div>
                ) : participants.length === 0 ? (
                    <div className="text-center py-2 text-gray-500">
                        No participants added yet.{' '}
                        <TextButton
                            onClick={onAddParticipant}
                        >
                            Add a participant
                        </TextButton>
                    </div>
                ) : (
                    <div>
                        <div className="text-xs text-gray-500 mb-2">Visible to you • {participants.length} participant{participants.length !== 1 ? 's' : ''}</div>
                        <div className="flex flex-wrap items-center gap-4">
                            {/* You avatar */}
                            <div className="flex flex-col items-center">
                                <div className="bg-gray-100 text-gray-700 rounded-full w-9 h-9 flex items-center justify-center mb-1 text-xs">
                                    You
                                </div>
                                <span className="text-xs">You</span>
                            </div>

                            {/* Participant avatars */}
                            {participants.map((participant) => (
                                <div
                                    key={`avatar-${participant.id}`}
                                    className="flex flex-col items-center"
                                    title={participant.client?.full_name}
                                >
                                    <div className="bg-gray-100 rounded-full w-9 h-9 flex items-center justify-center mb-1 text-xs uppercase">
                                        {participant.client?.full_name.split(' ').map(name => name[0]).join('')}
                                    </div>
                                    <span className="text-xs truncate w-14 text-center">{participant.client?.full_name.split(' ')[0]}</span>
                                </div>
                            ))}

                            {/* Add participant button as avatar */}
                            <div
                                className="flex flex-col items-center cursor-pointer"
                                onClick={onAddParticipant}
                            >
                                <div className="border-2 border-dashed border-gray-300 rounded-full w-9 h-9 flex items-center justify-center mb-1 text-gray-400 hover:text-gray-600 hover:border-gray-400">
                                    <Plus className="w-4 h-4" />
                                </div>
                                <span className="text-xs text-gray-400">Add</span>
                            </div>
                        </div>

                        {/* Participant detailed list */}
                        <div className="mt-4">
                            {participants.map((participant) => (
                                <div
                                    key={`list-${participant.id}`}
                                    className="flex items-center justify-between py-2 border-b border-gray-100 last:border-b-0"
                                >
                                    <div className="flex items-center">
                                        <div className="bg-gray-100 rounded-full w-8 h-8 flex items-center justify-center mr-3 text-xs uppercase">
                                            {participant.client?.full_name.split(' ').map(name => name[0]).join('')}
                                        </div>
                                        <div>
                                            <div className="font-medium text-sm">{participant.client?.full_name}</div>
                                            <div className="text-xs text-gray-500">{participant.client?.email}</div>
                                            {participant.role && (
                                                <div className="text-xs text-gray-500">{participant.role}</div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        {/* Invite button - only show if client doesn't have user_account_id and hasn't been invited yet */}
                                        {!participant.client?.user_account_id && !invitedParticipantIds.includes(participant.id) && (
                                            <button
                                                onClick={() => handleInviteParticipant(participant)}
                                                disabled={invitingParticipantId === participant.id}
                                                className={`text-gray-400 hover:text-blue-500 relative ${invitingParticipantId === participant.id ? 'opacity-50 cursor-not-allowed' : ''
                                                    }`}
                                                title="Invite to access project"
                                            >
                                                {invitingParticipantId === participant.id ? (
                                                    <>
                                                        <Spinner size="h-4 w-4" />
                                                        <span className="sr-only">Sending invitation...</span>
                                                    </>
                                                ) : (
                                                    <Mail className="w-4 h-4" />
                                                )}
                                            </button>
                                        )}

                                        {/* Invitation sent indicator */}
                                        {!participant.client?.user_account_id && invitedParticipantIds.includes(participant.id) && (
                                            <div className="flex items-center text-blue-500" title="Invitation sent">
                                                <Mail className="w-4 h-4" />
                                                <span className="text-xs ml-1">Invited</span>

                                                {/* Copy invitation link button (only if we have a token) */}
                                                {participantInvitationTokens[participant.id] && (
                                                    <button
                                                        onClick={() => handleCopyInvitationLink(participant)}
                                                        className="text-gray-400 hover:text-blue-500 ml-2"
                                                        title="Copy invitation link"
                                                    >
                                                        <Copy className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        )}

                                        {/* Has access indicator */}
                                        {participant.client?.user_account_id && (
                                            <div className="flex items-center text-green-500" title="Has project access">
                                                <Check className="w-4 h-4" />
                                                <span className="text-xs ml-1">Has access</span>
                                            </div>
                                        )}

                                        {/* Remove button */}
                                        <button
                                            onClick={() => openDeleteConfirmation(participant)}
                                            className="text-gray-400 hover:text-red-500"
                                            title="Remove participant"
                                        >
                                            <Trash className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Confirmation dialog for deleting participant */}
            <ConfirmDeleteDialog
                isOpen={isDeleteDialogOpen}
                onClose={cancelDelete}
                onConfirm={handleConfirmDelete}
                itemName={participantToDelete?.name}
                title="Remove Participant"
                message={
                    <p className="mb-4 text-sm text-gray-600">
                        Are you sure you want to remove <span className="font-semibold">{participantToDelete?.name}</span> from this project?
                        {participantToDelete && participants.find(p => p.id === participantToDelete.id)?.client?.user_account_id && (
                            <span className="block mt-2 text-amber-600">
                                This participant has an active account with access to this project.
                                Removing them will revoke their access.
                            </span>
                        )}
                    </p>
                }
                confirmButtonText="Remove"
            />
        </div>
    );
};

export default Participants; 