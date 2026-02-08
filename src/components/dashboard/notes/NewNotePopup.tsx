import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { NoteEditor } from "./NoteEditor";
import { supabase } from "../../../lib/supabase";
import { useUser } from "../../../hooks/useUser";
import Spinner from "../../common/Spinner";
import ModernSelect from "../../common/ModernSelect";
import NoteTypeSelectionModal from './NoteTypeSelectionModal';
import Button from "../../common/Button";

export interface NewNotePopupProps {
  onClose: () => void;
  initialNote?: {
    id?: string;
    title?: string;
    content?: string;
    notable_type?: string;
    notable_id?: string;
    projectName?: string;
    contactName?: string;
    created_at?: string;
  };
}

export const NewNotePopup: React.FC<NewNotePopupProps> = ({
  onClose,
  initialNote = {}
}) => {
  const { user } = useUser();
  const [title, setTitle] = useState(initialNote.title || "");
  const [content, setContent] = useState(initialNote.content || "");
  const [notableType, setNotableType] = useState(initialNote.notable_type === 'contact' ? 'client' : initialNote.notable_type || "");
  const [notableId, setNotableId] = useState(initialNote.notable_id || "");
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([]);
  const [contacts, setContacts] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [error, setError] = useState("");

  // State for the new selection modal
  // Show if it's a new note AND notableType hasn't been determined yet.
  const [showNoteTypeSelection, setShowNoteTypeSelection] = useState(!initialNote.id && !notableType);

  // Load projects and contacts from Supabase when the component mounts
  useEffect(() => {
    // If notable_id and notable_type are provided in initialNote, don't fetch all projects/contacts
    if (initialNote.notable_id && initialNote.notable_type) {
      return;
    }

    const fetchProjectsAndContacts = async () => {
      if (!user?.id) return;

      try {
        setProjectsLoading(true);
        // Fetch projects - use project_name instead of name
        const { data: projectsData, error: projectsError } = await supabase
          .from('projects')
          .select('id, project_name')
          .eq('user_id', user.id)
          .order('project_name', { ascending: true });

        if (projectsError) {
          console.error('Error fetching projects:', projectsError);
        } else if (projectsData) {
          // Map to match the interface we expect
          const formattedProjects = projectsData.map(project => ({
            id: project.id,
            name: project.project_name
          }));
          console.log('Fetched projects:', formattedProjects);
          setProjects(formattedProjects);
        }
      } catch (error) {
        console.error('Error fetching projects:', error);
      } finally {
        setProjectsLoading(false);
      }

      // Fetch contacts (using clients table instead of contacts)
      try {
        setContactsLoading(true);
        const { data: clientsData, error: clientsError } = await supabase
          .from('clients')
          .select('id, full_name, email')
          .eq('user_id', user.id)
          .order('full_name', { ascending: true });

        if (clientsError) {
          console.error('Error fetching clients:', clientsError);
        } else if (clientsData) {
          // Map to match the interface we expect - clients already have full_name
          const formattedClients = clientsData.map(client => ({
            id: client.id,
            name: client.full_name || client.email || 'Unnamed Client'
          }));
          console.log('Fetched clients:', formattedClients);
          setContacts(formattedClients);
        }
      } catch (error) {
        console.error('Error fetching clients:', error);
      } finally {
        setContactsLoading(false);
      }
    };

    fetchProjectsAndContacts();
  }, [user?.id, initialNote.notable_id, initialNote.notable_type]);

  // Handler for the new modal
  const handleNoteTypeSelected = (type: 'project' | 'client') => {
    setNotableType(type);
    setNotableId(""); // Reset ID when type changes, user needs to select specific item
    setShowNoteTypeSelection(false); // Hide the selection modal
  };

  const handleSave = async () => {
    if (!user?.id) {
      setError("You must be logged in to create notes");
      return;
    }

    if (!title.trim()) {
      setError("Please enter a note title");
      return;
    }

    // Ensure notable_type and notable_id are both set
    if (!notableType) { // Only notableType is strictly required before showing dropdowns
      setError("Please select whether the note is for a project or a client.");
      return;
    }
    // If notableType is set, but notableId is not, it means they haven't picked an item from the dropdown yet.
    // This specific check might be better placed before trying to save, or handled by disabling save button.
    // For now, let's assume they must pick an item if a type is chosen.
    if (notableType && !notableId) {
      setError(`Please select a specific ${notableType} for this note.`);
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Determine the notable_type - ensure 'client' is used for 'contact'
      const actualNotableType = notableType === 'contact' ? 'client' : notableType;

      const noteData = {
        title,
        content,
        notable_type: actualNotableType,
        notable_id: notableId,
        created_by: user.id,
        creator_id: user.id,
        creator_name: user.user_metadata?.full_name || user.email,
        creator_avatar: user.user_metadata?.avatar_url || null
      };

      let result;

      if (initialNote.id) {
        // Update existing note
        result = await supabase
          .from('notes')
          .update({
            title,
            content,
            notable_type: actualNotableType,
            notable_id: notableId,
            updated_at: new Date().toISOString()
          })
          .eq('id', initialNote.id)
          .eq('created_by', user.id); // Ensure user can only update their own notes
      } else {
        // Insert new note
        result = await supabase
          .from('notes')
          .insert([noteData]);
      }

      if (result.error) {
        console.error('Supabase error:', result.error);
        throw result.error;
      }

      // Dispatch event to refresh notes in the dashboard
      window.dispatchEvent(new Event('noteUpdate'));

      onClose();
    } catch (error: any) {
      console.error('Error saving note:', error);
      setError(error.message || 'Error saving note');
    } finally {
      setLoading(false);
    }
  };

  const handleProjectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;

    if (selectedId) {
      // If selecting a project, clear any contact selection
      setNotableType('project');
      setNotableId(selectedId);
    } else {
      // Only clear if we were on a project before
      if (notableType === 'project') {
        setNotableType('');
        setNotableId('');
      }
    }
  };

  const handleContactChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedId = e.target.value;

    if (selectedId) {
      // If selecting a contact, clear any project selection
      setNotableType('contact');
      setNotableId(selectedId);
    } else {
      // Only clear if we were on a contact before
      if (notableType === 'contact') {
        setNotableType('');
        setNotableId('');
      }
    }
  };

  // Get selected values for the dropdowns
  const selectedProjectId = notableType === 'project' ? notableId : '';
  const selectedContactId = notableType === 'contact' ? notableId : '';
  // For consistency in the UI and logic, let's use 'client' for selectedContactId as well if notableType is 'client'
  const finalSelectedContactId = notableType === 'client' ? notableId : '';

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Blurred background */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose}></div>

      {/* Show NoteTypeSelectionModal if it's a new note and type isn't selected */}
      {showNoteTypeSelection && (
        <NoteTypeSelectionModal
          isOpen={showNoteTypeSelection}
          onClose={onClose} // If they cancel the type selection, close the whole popup
          onSelectType={handleNoteTypeSelected}
        />
      )}

      {/* Note editor modal - only show if not showing type selection */}
      {!showNoteTypeSelection && (
        <motion.div
          className="relative w-full max-w-4xl z-10 overflow-hidden rounded-xl border border-gray-200 shadow-xl bg-white max-h-[90vh] flex flex-col"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: "spring", bounce: 0.3 }}
        >
          {/* Header */}
          <div className="flex justify-between items-center p-5 border-b border-gray-200 bg-gray-50 rounded-t-xl">
            <h2 className="text-xl font-semibold text-gray-800">
              {initialNote.id ? 'Edit Note' : 'Create New Note'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M6 18L18 6M6 6L18 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <div className="p-6 overflow-y-auto flex-grow space-y-5">
            {error && (
              <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-lg border border-red-300">
                {error}
              </div>
            )}

            {/* Title input */}
            <div>
              <label htmlFor="note-title" className="block text-sm font-medium text-gray-700 mb-1">
                Title
              </label>
              <input
                id="note-title"
                type="text"
                className="w-full p-2.5 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500 shadow-sm"
                placeholder="Note title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* Linking section - Conditionally render based on notableType and initialNote */}
            {notableType && (
              <div className="space-y-1.5">
                {initialNote.notable_id && initialNote.notable_type === 'project' ? (
                  <div>
                    <p className="block text-sm font-medium text-gray-700">
                      Link to:
                    </p>
                    <div className="p-2.5 border border-gray-200 rounded-md bg-gray-50 text-sm text-gray-800">
                      Project: <strong>{initialNote.projectName || 'N/A'}</strong>
                    </div>
                  </div>
                ) : initialNote.notable_id && initialNote.notable_type === 'client' ? (
                  <div>
                    <p className="block text-sm font-medium text-gray-700">
                      Link to:
                    </p>
                    <div className="p-2.5 border border-gray-200 rounded-md bg-gray-50 text-sm text-gray-800">
                      Client: <strong>{initialNote.contactName || 'N/A'}</strong>
                    </div>
                  </div>
                ) : (
                  // Only show dropdowns if not pre-linked via initialNote
                  <>
                    <p className="block text-sm font-medium text-gray-700">
                      Link to:
                    </p>
                    {notableType === 'project' && (
                      <div>
                        <label htmlFor="projectLink" className="block text-xs font-medium text-gray-500 mb-1">
                          Project
                        </label>
                        {projectsLoading ? (
                          <div className="flex items-center p-2.5 border border-gray-300 rounded-md bg-gray-50">
                            <Spinner size="h-4 w-4 mr-2" /> <span className="text-sm text-gray-500">Loading projects...</span>
                          </div>
                        ) : (
                          <ModernSelect
                            label=""
                            name="projectLink"
                            value={selectedProjectId}
                            onChange={(e) => handleProjectChange({ target: { value: e.target.value } } as React.ChangeEvent<HTMLSelectElement>)}
                            options={projects.map(project => ({ value: project.id, label: project.name }))}
                            placeholder="Select Project..."
                            containerClassName="mb-0"
                          />
                        )}
                      </div>
                    )}

                    {notableType === 'client' && (
                      <div>
                        <label htmlFor="clientLink" className="block text-xs font-medium text-gray-500 mb-1">
                          Client
                        </label>
                        {contactsLoading ? (
                          <div className="flex items-center p-2.5 border border-gray-300 rounded-md bg-gray-50">
                            <Spinner size="h-4 w-4 mr-2" /> <span className="text-sm text-gray-500">Loading clients...</span>
                          </div>
                        ) : (
                          <ModernSelect
                            label=""
                            name="clientLink"
                            value={finalSelectedContactId}
                            onChange={(e) => handleContactChange({ target: { value: e.target.value } } as React.ChangeEvent<HTMLSelectElement>)}
                            options={contacts.map(contact => ({ value: contact.id, label: contact.name }))}
                            placeholder="Select Client..."
                            containerClassName="mb-0"
                          />
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Note editor */}
            <div>
              <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-1">
                Content
              </label>
              <div className="min-h-[250px] sm:min-h-[300px] border border-gray-300 rounded-md shadow-sm overflow-hidden">
                <NoteEditor
                  initialContent={content}
                  onChange={setContent}
                />
              </div>
            </div>
          </div>

          {/* Footer with actions */}
          <div className="flex justify-end items-center p-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
            <Button
              variant="secondary"
              onClick={onClose}
              className="mr-3"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={loading}
              variant="primary"
            >
              {loading ? (
                <span className="flex items-center justify-center">
                  <Spinner size="h-4 w-4" />
                  <span className="ml-2">Saving...</span>
                </span>
              ) : (
                'Save Note'
              )}
            </Button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}; 