import React, { useState, useEffect } from 'react';
import { supabase } from '../../../../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import EmptyState from '../../../common/EmptyState';
import { NoNotesIcon } from '../../icons';
import TextButton from '../../../common/TextButton';
import InfoIconWithTooltip from '../../../common/InfoIconWithTooltip';
import Spinner from '../../../common/Spinner';
import DashboardListItem from '../../../common/DashboardListItem';
import { Trash2, FileText, User } from 'lucide-react';

interface Note {
  id: string;
  title: string;
  content: string;
  created_at: string;
  notable_type: string | null;
  notable_id: string | null;
  project_name?: string;
  client_name?: string;
  associated_display_name?: string;
  associated_display_icon?: React.ReactNode;
}

interface RecentNotesPanelProps {
  userId: string | undefined;
  onNoteClick: (note: Note) => void;
  onNewNoteClick: () => void;
  onDeleteNote?: (noteId: string) => Promise<void>;
  deleteLoading?: string | null;
}

const RecentNotesPanel: React.FC<RecentNotesPanelProps> = ({
  userId,
  onNoteClick,
  onNewNoteClick,
  onDeleteNote,
  deleteLoading
}) => {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<string | null>(null);

  // Format relative time for notes
  const formatNoteDate = (timestamp: string): string => {
    const activityDate = new Date(timestamp);
    const currentDate = new Date();
    const secondsPast = (currentDate.getTime() - activityDate.getTime()) / 1000;

    if (secondsPast < 60) {
      return 'Just now';
    }
    if (secondsPast < 3600) {
      const minutes = Math.floor(secondsPast / 60);
      return `${minutes}m ago`;
    }
    if (secondsPast <= 86400) { // Up to 24 hours
      const hours = Math.floor(secondsPast / 3600);
      return `${hours}h ago`;
    }
    // For older dates
    if (activityDate.getFullYear() === currentDate.getFullYear()) {
      return activityDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); // e.g., Apr 29
    }
    return activityDate.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); // e.g., Apr 29, 2023
  };

  // Fetch recent notes from DB
  const fetchNotes = async () => {
    if (!userId) {
      setNotes([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { data: notesData, error: notesError } = await supabase
        .from('notes')
        .select('id, title, content, created_at, notable_type, notable_id')
        .eq('created_by', userId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (notesError) {
        console.error("Error fetching notes:", notesError);
        throw new Error('Could not fetch recent notes.');
      }

      if (!notesData) {
        setNotes([]);
        setLoading(false);
        return;
      }

      const enrichedNotes = await Promise.all(
        notesData.map(async (note) => {
          let associatedName;
          let associatedIcon;

          if (note.notable_type && note.notable_id) {
            if (note.notable_type === 'Project') {
              const { data: projectData, error: projectError } = await supabase
                .from('projects')
                .select('project_name')
                .eq('id', note.notable_id)
                .single();
              if (projectData && !projectError) {
                associatedName = projectData.project_name;
                associatedIcon = <FileText size={12} className="mr-1 text-gray-400" />;
              }
            } else if (note.notable_type === 'Client') {
              const { data: clientData, error: clientError } = await supabase
                .from('clients')
                .select('client_name') // Assuming the column is client_name
                .eq('id', note.notable_id)
                .single();
              if (clientData && !clientError) {
                associatedName = clientData.client_name;
                associatedIcon = <User size={12} className="mr-1 text-gray-400" />;
              }
            }
            // Add other notable_types here, e.g., 'Contact'
          }
          return {
            ...note,
            associated_display_name: associatedName,
            associated_display_icon: associatedIcon,
          };
        })
      );

      setNotes(enrichedNotes as Note[]);
    } catch (error: any) {
      console.error("Notes fetch failed:", error);
      setError(error.message || 'Failed to load notes');
      setNotes([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch notes on mount and when userId changes
  useEffect(() => {
    fetchNotes();
  }, [userId]);

  // Listen for note updates
  useEffect(() => {
    const handleNoteUpdate = () => fetchNotes();
    window.addEventListener('noteUpdate', handleNoteUpdate);

    return () => {
      window.removeEventListener('noteUpdate', handleNoteUpdate);
    };
  }, [userId]);

  const handleDelete = (e: React.MouseEvent, noteId: string) => {
    e.stopPropagation(); // Prevent opening the note when clicking delete
    setNoteToDelete(noteId);
  };

  const confirmDelete = () => {
    if (noteToDelete && onDeleteNote) {
      onDeleteNote(noteToDelete);
      setNoteToDelete(null);
    }
  };

  const cancelDelete = () => {
    setNoteToDelete(null);
  };

  // Find the note title for display in the modal
  const getNoteTitle = () => {
    if (!noteToDelete) return '';
    const note = notes.find(n => n.id === noteToDelete);
    return note?.title || 'Untitled Note';
  };

  return (
    <div id="notes-section" className="bg-white rounded-md shadow-sm p-4 h-[400px] flex flex-col">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-medium flex items-center gap-1">
          Recent Notes
          <InfoIconWithTooltip tooltipText="Shows your most recently created or updated notes." />
        </h2>
        <TextButton onClick={onNewNoteClick}>
          + New Note
        </TextButton>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-8 flex-grow">
          <Spinner size="h-6 w-6" />
          <div className="text-center mt-2 text-gray-500">Loading notes...</div>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-8 flex-grow">
          <div className="text-center text-red-500">{error}</div>
          <button
            className="mt-2 text-blue-600 text-sm"
            onClick={() => fetchNotes()}
          >
            Try again
          </button>
        </div>
      ) : notes.length > 0 ? (
        <div className="space-y-2 overflow-y-auto pr-1 flex-grow">
          {notes.map(note => {
            return (
              <DashboardListItem
                key={note.id}
                onClick={() => onNoteClick(note)}
                leadingAccessory={(
                  <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center flex-shrink-0">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 4H6C4.89543 4 4 4.89543 4 6V18C4 19.1046 4.89543 20 6 20H18C19.1046 20 20 19.1046 20 18V12M9 15H12L20 7L17 4L9 12V15Z" />
                    </svg>
                  </div>
                )}
                title={note.title || 'Untitled Note'}
                subtitle={note.associated_display_name ? (
                  <span className="flex items-center">
                    {note.associated_display_icon}
                    {note.associated_display_name}
                  </span>
                ) : undefined}
                date={formatNoteDate(note.created_at)}
                trailingActions={onDeleteNote && (
                  <button
                    onClick={(e) => handleDelete(e, note.id)}
                    className="text-gray-500 hover:text-red-600 p-1 transition-opacity"
                    title="Delete note"
                    disabled={deleteLoading === note.id}
                  >
                    {deleteLoading === note.id ? (
                      <Spinner size="h-4 w-4" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                )}
              />
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center flex-grow">
          <EmptyState
            icon={<NoNotesIcon />}
            description="No notes yet. Create one to get started."
            buttonText="Create Note"
            onButtonClick={onNewNoteClick}
          />
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {noteToDelete && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <motion.div
              className="absolute inset-0 bg-black/60"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={cancelDelete}
            />

            {/* Modal */}
            <motion.div
              className="relative z-10 bg-white rounded-xl max-w-md w-full mx-4 overflow-hidden shadow-xl"
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ type: "spring", bounce: 0.3 }}
            >
              <div className="p-5 border-b border-gray-200">
                <h3 className="text-lg font-medium">Delete Note</h3>
              </div>

              <div className="p-5">
                <p className="text-gray-600">
                  Are you sure you want to delete the note "<span className="font-medium">{getNoteTitle()}</span>"? This action cannot be undone.
                </p>
              </div>

              <div className="flex justify-end p-4 bg-gray-50 border-t border-gray-200">
                <button
                  onClick={cancelDelete}
                  className="px-4 py-2 text-gray-700 font-medium rounded-lg mr-2 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmDelete}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700"
                  disabled={deleteLoading === noteToDelete}
                >
                  {deleteLoading === noteToDelete ? (
                    <span className="flex items-center justify-center">
                      <Spinner size="h-4 w-4" />
                      <span className="ml-2">Deleting...</span>
                    </span>
                  ) : (
                    'Delete Note'
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default RecentNotesPanel; 