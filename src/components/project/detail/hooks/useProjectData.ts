import { useState, useEffect } from 'react';
import { getProjectById, updateProjectNotes } from '../../../../lib/projectService';
import { Project } from '../../../../types/project';
import { supabase } from '../../../../lib/supabase';

// Define the type for a project note based on Supabase table structure
export interface ProjectNote {
    id: string;
    title: string;
    content: string;
    created_at: string;
    notable_id: string; // Should match projectId
    notable_type: 'project' | 'client'; // Should be 'project' for these notes
    // Optional fields that might be present
    creator_name?: string;
    creator_avatar?: string;
}

export const useProjectData = (projectId: string | undefined) => {
    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [showNewNotePopup, setShowNewNotePopup] = useState(false);

    // State for project-specific notes
    const [projectNotesList, setProjectNotesList] = useState<ProjectNote[]>([]);
    const [loadingNotes, setLoadingNotes] = useState(false);
    const [notesError, setNotesError] = useState<string | null>(null); // Error state for fetching notes

    // Function to fetch notes for the current project
    const fetchProjectNotes = async (currentProjectId: string) => {
        if (!currentProjectId) return;
        setLoadingNotes(true);
        setNotesError(null);
        try {
            const { data, error } = await supabase
                .from('notes')
                .select('*')
                .eq('notable_id', currentProjectId)
                .eq('notable_type', 'project')
                .order('created_at', { ascending: false });

            if (error) {
                console.error('Error fetching project notes:', error);
                throw new Error(`Failed to fetch project notes: ${error.message}`);
            }
            setProjectNotesList(data as ProjectNote[] || []);
        } catch (err) {
            console.error(err);
            setNotesError(err instanceof Error ? err.message : 'An unknown error occurred while fetching notes.');
        } finally {
            setLoadingNotes(false);
        }
    };

    useEffect(() => {
        const loadProject = async () => {
            if (!projectId) {
                setError('No project ID provided');
                setLoading(false);
                return;
            }
            setLoading(true); // Ensure loading is true at the start of loadProject
            try {
                const session = await supabase.auth.getSession();
                if (!session.data.session?.user.id) {
                    throw new Error('Please log in to view project details');
                }

                const { data, error } = await getProjectById(projectId);

                if (error) {
                    throw new Error(`Error loading project: ${error.message}`);
                }

                if (!data) {
                    throw new Error('Project not found');
                }

                setProject(data);
                // Fetch notes for this project after project data is loaded
                await fetchProjectNotes(data.id);

                // Check if this is a newly created project from URL params
                const urlParams = new URLSearchParams(window.location.search);
                if (urlParams.get('new') === 'true') {
                    // Show the participant modal after a 1-second delay (handled in parent component)
                    return true;
                }
                return false;
            } catch (err) {
                console.error('Error in loadProject:', err);
                setError(err instanceof Error ? err.message : 'Failed to load project');
                return false;
            } finally {
                setLoading(false); // setLoading to false after all operations
            }
        };

        loadProject();
    }, [projectId]);

    // Effect to refetch notes when the NewNotePopup is closed
    useEffect(() => {
        // Only refetch if the popup was previously shown and is now hidden, and we have a projectId
        if (!showNewNotePopup && projectId) {
            // This check ensures we don't refetch on initial load if popup isn't shown
            // A more robust way might be to track if the popup *was* open.
            // For now, this means if a note was added/edited, list updates.
            fetchProjectNotes(projectId);
        }
    }, [showNewNotePopup, projectId]);

    const handleProjectUpdated = async () => {
        // Reload the project after update
        if (projectId) {
            setLoading(true);
            try {
                const { data } = await getProjectById(projectId);
                if (data) {
                    setProject(data);
                    // Also refetch notes if project data is reloaded
                    await fetchProjectNotes(data.id);
                }
            } catch (err) {
                console.error('Error reloading project:', err);
            }
            setLoading(false);
        }
    };

    return {
        project,
        loading,
        error,
        handleProjectUpdated,
        showNewNotePopup,
        setShowNewNotePopup,
        // Add notes related state and functions
        projectNotesList,
        loadingNotes,
        notesError,
        fetchProjectNotes // Exposing fetchProjectNotes might be useful for manual refresh
    };
}; 