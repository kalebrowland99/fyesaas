import React, { useState, useEffect } from 'react';
import { NewNotePopup } from './NewNotePopup';

interface Note {
  id: string;
  title: string;
  content: string;
  projectId?: string;
  projectName?: string;
  contactId?: string;
  contactName?: string;
  timestamp: string;
}

interface NotesControllerProps {
  userId: string | undefined;
  showNotePopup?: boolean;
  setShowNotePopup?: (show: boolean) => void;
  selectedNote?: {
    id?: string;
    title?: string;
    content?: string;
    projectId?: string;
    projectName?: string;
    contactId?: string;
    contactName?: string;
  } | undefined;
  setSelectedNote?: (note: any) => void;
  setToastText?: (toast: {type: 'success' | 'error', message: string}) => void;
  setShowToast?: (show: boolean) => void;
}

export const NotesController: React.FC<NotesControllerProps> = ({
  userId,
  showNotePopup = false,
  setShowNotePopup,
  selectedNote,
  setSelectedNote,
  setToastText,
  setShowToast
}) => {
  // Use internal state if props are not provided
  const [internalShowNotePopup, setInternalShowNotePopup] = useState(false);
  const [internalSelectedNote, setInternalSelectedNote] = useState<{
    id?: string;
    title?: string;
    content?: string;
    projectId?: string;
    projectName?: string;
    contactId?: string;
    contactName?: string;
  } | undefined>(undefined);
  const [notes, setNotes] = useState<Note[]>([]);

  // Determine which state variables to use
  const actualShowNotePopup = setShowNotePopup ? showNotePopup : internalShowNotePopup;
  const actualSetShowNotePopup = setShowNotePopup || setInternalShowNotePopup;
  const actualSelectedNote = setSelectedNote ? selectedNote : internalSelectedNote;
  const actualSetSelectedNote = setSelectedNote || setInternalSelectedNote;

  // Load saved notes on mount and when notes are updated
  useEffect(() => {
    const loadNotes = () => {
      const savedNotes = JSON.parse(localStorage.getItem('notes') || '[]');
      setNotes(savedNotes);
    };

    // Load notes initially
    loadNotes();

    // Add custom event listener for note updates
    const handleNoteUpdate = () => loadNotes();
    window.addEventListener('noteUpdate', handleNoteUpdate);

    // Cleanup
    return () => {
      window.removeEventListener('noteUpdate', handleNoteUpdate);
    };
  }, []);

  // Handlers for note interactions
  const handleNotePopupClose = () => {
    actualSetShowNotePopup(false);
    actualSetSelectedNote(undefined);
  };

  const handleNoteClick = (note: any) => {
    actualSetSelectedNote({
      id: note.id,
      title: note.title,
      content: note.content,
    });
    actualSetShowNotePopup(true);
  };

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

  return (
    <>
      {/* Note Popup */}
      {actualShowNotePopup && (
        <NewNotePopup 
          onClose={handleNotePopupClose} 
          initialNote={actualSelectedNote || undefined} 
        />
      )}
    </>
  );
};

export default NotesController; 