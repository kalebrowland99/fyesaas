import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { supabase } from "../../../lib/supabase";
import { useUser } from "../../../hooks/useUser";
import Spinner from '../../common/Spinner';
import ModernSelect from '../../common/ModernSelect';

interface NewTaskPopupProps {
  onClose: () => void;
  onSuccess?: () => void;
  initialTask?: {
    id?: string;
    description?: string;
    project_id?: string;
    due_date?: string;
    due_time?: string;
    reminder_minutes?: number;
  };
}

export const NewTaskPopup: React.FC<NewTaskPopupProps> = ({
  onClose,
  onSuccess,
  initialTask = {}
}) => {
  const { user } = useUser();
  const [description, setDescription] = useState(initialTask.description || '');
  const [projectId, setProjectId] = useState(initialTask.project_id || '');
  const [projects, setProjects] = useState<Array<{id: string; name: string}>>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  
  const [hasDueDate, setHasDueDate] = useState(!!initialTask.due_date);
  const [dueDate, setDueDate] = useState(initialTask.due_date || new Date().toISOString().split('T')[0]); // Format as YYYY-MM-DD
  const [dueTime, setDueTime] = useState(initialTask.due_time || '12:00');
  
  const [hasReminder, setHasReminder] = useState(initialTask.reminder_minutes !== undefined);
  const [reminderMinutes, setReminderMinutes] = useState(initialTask.reminder_minutes || 0); // 0 means "at due time"
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Load projects from Supabase when the component mounts
  useEffect(() => {
    const fetchProjects = async () => {
      if (!user?.id) return;

      try {
        setProjectsLoading(true);
        // Fetch projects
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
          setProjects(formattedProjects);
        }
      } catch (error) {
        console.error('Error fetching projects:', error);
      } finally {
        setProjectsLoading(false);
      }
    };

    fetchProjects();
  }, [user?.id]);

  const handleCreateTask = async () => {
    if (!user?.id) {
      setError('You must be logged in to create tasks');
      return;
    }

    if (!description.trim()) {
      setError('Please enter a task description');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const taskData = {
        user_id: user.id,
        description,
        project_id: projectId || null,
        due_date: hasDueDate ? dueDate : null,
        due_time: hasDueDate ? dueTime : null,
        reminder_minutes: hasReminder ? reminderMinutes : null,
      };

      let result;
      
      if (initialTask.id) {
        // Update existing task
        result = await supabase
          .from('tasks')
          .update({
            description,
            project_id: projectId || null,
            due_date: hasDueDate ? dueDate : null,
            due_time: hasDueDate ? dueTime : null,
            reminder_minutes: hasReminder ? reminderMinutes : null,
            updated_at: new Date().toISOString()
          })
          .eq('id', initialTask.id)
          .eq('user_id', user.id); // Ensure user can only update their own tasks
      } else {
        // Insert new task
        result = await supabase
          .from('tasks')
          .insert([taskData]);
      }

      if (result.error) {
        console.error('Supabase error:', result.error);
        throw result.error;
      }
      
      // Dispatch event to refresh tasks in the dashboard
      window.dispatchEvent(new Event('taskUpdate'));
      
      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (error: any) {
      console.error('Error saving task:', error);
      setError(error.message || 'Error saving task');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTask = async () => {
    if (!user?.id || !initialTask.id) {
      return;
    }

    try {
      setLoading(true);
      setError('');

      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', initialTask.id)
        .eq('user_id', user.id); // Ensure user can only delete their own tasks

      if (error) {
        throw error;
      }
      
      // Dispatch event to refresh tasks in the dashboard
      window.dispatchEvent(new Event('taskUpdate'));
      
      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (error: any) {
      console.error('Error deleting task:', error);
      setError(error.message || 'Error deleting task');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        transition={{ duration: 0.2 }}
        className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4"
      >
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold">{initialTask.id ? 'Edit task' : 'Add task'}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M6 18L18 6M6 6l12 12"
              ></path>
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Task Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Task description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Write a task description"
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Project Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Project
            </label>
            <ModernSelect
              label=""
              name="projectId"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              options={projects.map(project => ({ value: project.id, label: project.name }))}
              placeholder="Search for a project"
              disabled={projectsLoading}
              containerClassName="mb-0"
            />
            {projectsLoading && (
              <div className="flex items-center text-sm text-gray-500 mt-1">
                <Spinner size="h-4 w-4" />
                <span className="ml-2">Loading projects...</span>
              </div>
            )}
          </div>

          {/* Due Date Checkbox */}
          <div className="flex items-center">
            <input
              id="dueDate"
              type="checkbox"
              checked={hasDueDate}
              onChange={(e) => setHasDueDate(e.target.checked)}
              className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
            />
            <label htmlFor="dueDate" className="ml-2 block text-sm text-gray-700">
              Set due date
            </label>
          </div>

          {/* Due Date and Time Selectors */}
          {hasDueDate && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Due date
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Due time
                </label>
                <input
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          )}

          {/* Reminder Checkbox */}
          {hasDueDate && (
            <div className="flex items-center">
              <input
                id="reminder"
                type="checkbox"
                checked={hasReminder}
                onChange={(e) => setHasReminder(e.target.checked)}
                className="h-4 w-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
              />
              <label htmlFor="reminder" className="ml-2 block text-sm text-gray-700">
                Set due time reminder
              </label>
            </div>
          )}

          {/* Reminder Time Selector */}
          {hasDueDate && hasReminder && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                At time of due date
              </label>
              <ModernSelect
                label=""
                name="reminderMinutes"
                value={reminderMinutes.toString()}
                onChange={(e) => setReminderMinutes(Number(e.target.value))}
                options={[
                  { value: "0", label: "At due time" },
                  { value: "5", label: "5 minutes before" },
                  { value: "10", label: "10 minutes before" },
                  { value: "15", label: "15 minutes before" },
                  { value: "30", label: "30 minutes before" },
                  { value: "60", label: "1 hour before" },
                  { value: "120", label: "2 hours before" },
                  { value: "1440", label: "1 day before" },
                ]}
                containerClassName="mb-0"
              />
            </div>
          )}

          {error && (
            <div className="text-red-500 text-sm mt-2">{error}</div>
          )}
        </div>

        <div className="px-6 py-4 bg-gray-50 border-t flex justify-between rounded-b-lg">
          {/* Delete confirmation dialog */}
          {deleteConfirmOpen && (
            <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60">
              <div className="bg-white p-6 rounded-lg shadow-xl max-w-sm mx-4">
                <h3 className="text-lg font-semibold mb-2">Delete this task?</h3>
                <p className="text-gray-600 mb-4">This action cannot be undone.</p>
                <div className="flex justify-end space-x-3">
                  <button
                    onClick={() => setDeleteConfirmOpen(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteTask}
                    className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}
          
          {/* Delete button - only visible when editing */}
          {initialTask.id && (
            <button
              onClick={() => setDeleteConfirmOpen(true)}
              disabled={loading}
              className="px-4 py-2 border border-red-300 text-red-600 font-medium rounded-md hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              Delete
            </button>
          )}
          
          <button
            onClick={handleCreateTask}
            disabled={loading}
            className="px-4 py-2 bg-black text-white font-medium rounded-md hover:bg-gray-900 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 disabled:opacity-70 disabled:cursor-not-allowed uppercase"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <Spinner size="h-5 w-5" />
                <span className="ml-2">{initialTask.id ? 'Updating...' : 'Creating...'}</span>
              </span>
            ) : (
              initialTask.id ? "Update Task" : "Create Task"
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}; 