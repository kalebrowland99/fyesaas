import React, { useState } from 'react';
import { NewNotePopup } from './NewNotePopup';
import RecentNotesPanel from './panels/RecentNotesPanel';
import { supabase } from '../../../lib/supabase';

interface Note {
  id: string;
  title: string;
  content: string;
  created_at: string;
  notable_type: string | null;
  notable_id: string | null;
}

interface NotesManagerProps {
  userId: string | undefined;
}

const NotesManager: React.FC<NotesManagerProps> = ({ userId }) => {
  const [showNotePopup, setShowNotePopup] = useState(false);
  const [selectedNote, setSelectedNote] = useState<{
    id?: string;
    title?: string;
    content?: string;
    notable_type?: string;
    notable_id?: string;
  } | undefined>(undefined);
  const [deleteLoading, setDeleteLoading] = useState<string | null>(null);

  const handleNoteClick = (note: Note) => {
    setSelectedNote({
      id: note.id,
      title: note.title,
      content: note.content,
      notable_type: note.notable_type === null ? undefined : note.notable_type,
      notable_id: note.notable_id === null ? undefined : note.notable_id
    });
    setShowNotePopup(true);
  };

  const handleNewNoteClick = () => {
    setSelectedNote(undefined);
    setShowNotePopup(true);
  };

  const handleClosePopup = () => {
    setShowNotePopup(false);
    setSelectedNote(undefined);
  };

  const handleDeleteNote = async (noteId: string) => {
    if (!userId || !noteId) return;

    try {
      setDeleteLoading(noteId);

      // Delete note from database
      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', noteId)
        .eq('created_by', userId); // Ensure user can only delete their own notes

      if (error) {
        console.error('Error deleting note:', error);
        throw error;
      }

      // Dispatch event to refresh notes in the dashboard
      window.dispatchEvent(new Event('noteUpdate'));
    } catch (error: any) {
      console.error('Failed to delete note:', error);
      alert('Failed to delete note. Please try again.');
    } finally {
      setDeleteLoading(null);
    }
  };

  return (
    <>
      <RecentNotesPanel
        userId={userId}
        onNoteClick={handleNoteClick}
        onNewNoteClick={handleNewNoteClick}
        onDeleteNote={handleDeleteNote}
        deleteLoading={deleteLoading}
      />

      {showNotePopup && (
        <NewNotePopup
          onClose={handleClosePopup}
          initialNote={selectedNote}
        />
      )}
    </>
  );
};

export default NotesManager; 