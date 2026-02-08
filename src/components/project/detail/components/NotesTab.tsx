import React from 'react';
import Button from '../../../common/Button';
import { PlusCircle, MessageSquareText, AlertTriangle } from 'lucide-react';
import { NewNotePopup, NewNotePopupProps } from '../../../dashboard/notes/NewNotePopup';
import { ProjectNote } from '../hooks/useProjectData';
import Spinner from '../../../common/Spinner';

const formatNoteTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });
};

interface NotesTabProps {
    projectId: string | undefined;
    projectName: string | undefined;
    showNewNotePopup: boolean;
    setShowNewNotePopup: (show: boolean) => void;
    projectNotesList: ProjectNote[];
    loadingNotes: boolean;
    notesError: string | null;
}

const NotesTab: React.FC<NotesTabProps> = ({
    projectId,
    projectName,
    showNewNotePopup,
    setShowNewNotePopup,
    projectNotesList,
    loadingNotes,
    notesError
}) => {
    return (
        <div className="bg-white rounded-lg p-6 shadow">
            <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-gray-800 flex items-center">
                    <MessageSquareText className="w-6 h-6 mr-2 text-blue-600" />
                    Project Notes
                </h2>
                <Button
                    onClick={() => setShowNewNotePopup(true)}
                    variant="primary"
                    size="sm"
                    className="flex items-center"
                >
                    <PlusCircle className="w-4 h-4 mr-1.5" />
                    Add New Note
                </Button>
            </div>

            {loadingNotes && (
                <div className="flex justify-center items-center py-10">
                    <Spinner size="h-8 w-8" />
                    <p className="ml-2 text-gray-600">Loading notes...</p>
                </div>
            )}

            {!loadingNotes && notesError && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg relative mb-4 flex items-start" role="alert">
                    <AlertTriangle className="w-5 h-5 mr-2 mt-0.5 text-red-600" />
                    <div>
                        <strong className="font-semibold">Error loading notes</strong>
                        <p className="text-sm">{notesError}</p>
                    </div>
                </div>
            )}

            {!loadingNotes && !notesError && (
                <>
                    {projectNotesList.length === 0 ? (
                        <div className="text-center py-10">
                            <MessageSquareText className="w-12 h-12 mx-auto text-gray-400 mb-3" />
                            <p className="text-gray-500">No notes added for this project yet.</p>
                            <p className="text-sm text-gray-400 mt-1">Click "Add New Note" to get started.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {projectNotesList.map((note) => (
                                <div key={note.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200 hover:shadow-md transition-shadow duration-150">
                                    <div className="flex justify-between items-start mb-1">
                                        <h3 className="text-md font-semibold text-gray-800 truncate pr-2" title={note.title}>{note.title}</h3>
                                        <span className="text-xs text-gray-500 whitespace-nowrap pt-0.5">
                                            {formatNoteTimestamp(note.created_at)}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-600 line-clamp-2" title={note.content ? (note.content.length > 100 ? note.content : undefined) : undefined}>
                                        {note.content || <span className="italic text-gray-400">No content</span>}
                                    </p>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}

            {showNewNotePopup && projectId && projectName && (
                <NewNotePopup
                    onClose={() => setShowNewNotePopup(false)}
                    initialNote={{
                        notable_id: projectId,
                        notable_type: 'project',
                        projectName: projectName
                    } as NewNotePopupProps['initialNote']}
                />
            )}
        </div>
    );
};

export default NotesTab; 