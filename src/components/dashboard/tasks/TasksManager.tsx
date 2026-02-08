import React, { useState, useEffect, useMemo } from 'react';
import { AnimatePresence } from 'framer-motion';
import { supabase } from '../../../lib/supabase';
import { NewTaskPopup } from './NewTaskPopup';
import EmptyState from '../../common/EmptyState';
import { NoTasksIcon } from '../icons';
import TextButton from '../../common/TextButton';
import InfoIconWithTooltip from '../../common/InfoIconWithTooltip';
import Spinner from '../../common/Spinner';
import ConfirmDeleteDialog from '../../common/ConfirmDeleteDialog';
import DashboardListItem from '../../common/DashboardListItem';
import { Check, Clock, Trash2 } from 'lucide-react';

interface Task {
  id: string;
  description: string;
  project_id: string | null;
  project_name?: string;
  due_date: string | null;
  due_time: string | null;
  reminder_minutes: number | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
  user_id?: string; // Ensure user_id is part of the task for deletions if needed by RLS
}

interface TasksManagerProps {
  userId?: string;
  displayMode?: 'widget' | 'page';
}

export const TasksManager: React.FC<TasksManagerProps> = ({ userId, displayMode = 'widget' }) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTaskPopup, setShowTaskPopup] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | undefined>(undefined);
  const [taskFilter, setTaskFilter] = useState<'all' | 'incomplete' | 'complete'>('incomplete');
  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = useState<string | null>(null);
  const [taskToDeleteName, setTaskToDeleteName] = useState<string | undefined>(undefined);

  const loadTasks = async () => {
    if (!userId) {
      setTasks([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError(null);
      const { data, error } = await supabase
        .from('tasks')
        .select(`
          *,
          projects:project_id (
            project_name
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      const formattedTasks = data.map((task: any) => ({
        ...task,
        project_name: task.projects?.project_name || null
      }));
      setTasks(formattedTasks);
    } catch (err: any) {
      console.error('Error loading tasks:', err);
      setError(err.message || 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, [userId]);

  useEffect(() => {
    const handleTaskUpdate = () => loadTasks();
    window.addEventListener('taskUpdate', handleTaskUpdate);
    return () => {
      window.removeEventListener('taskUpdate', handleTaskUpdate);
    };
  }, []);

  useEffect(() => {
    if (displayMode === 'page') {
      setTaskFilter('incomplete');
    }
  }, [displayMode]);

  const handleTaskClick = (task: Task) => {
    setSelectedTask(task);
    setShowTaskPopup(true);
  };

  const handleAddTaskLinkClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setSelectedTask(undefined);
    setShowTaskPopup(true);
  };

  const formatTaskDueDate = (task: Task) => {
    if (!task.due_date) return displayMode === 'page' ? '–' : null;
    const dueDate = new Date(task.due_date);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);

    if (displayMode === 'page') {
      if (dueDate.toDateString() === today.toDateString()) return 'Today';
      if (dueDate.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
      return dueDate.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        // year: dueDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined // No year in new screenshot
      });
    }
    // Widget mode formatting (remains the same)
    if (dueDate.toDateString() === today.toDateString()) return 'Today';
    if (dueDate.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return dueDate.toLocaleDateString('en-US', {
      month: 'short', day: 'numeric',
      year: dueDate.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
    });
  };

  const isTaskOverdue = (task: Task) => {
    if (!task.due_date || task.completed_at) return false;
    const now = new Date();
    const dueDate = new Date(task.due_date);
    if (task.due_time) {
      const [hours, minutes] = task.due_time.split(':').map(Number);
      dueDate.setHours(hours, minutes, 0, 0);
    } else {
      dueDate.setHours(23, 59, 59, 999);
    }
    return now > dueDate;
  };

  const formatTaskDueTime = (task: Task) => {
    if (!task.due_time) return displayMode === 'page' ? 'Select' : null;
    const [hours, minutes] = task.due_time.split(':');
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes.padStart(2, '0')} ${ampm}`;
  };

  const formatCompletionDate = (task: Task) => {
    if (!task.completed_at) {
      return null;
    }

    const completionDate = new Date(task.completed_at);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const isToday = completionDate.toDateString() === today.toDateString();
    const isYesterday = completionDate.toDateString() === yesterday.toDateString();

    if (isToday) {
      return 'Today';
    } else if (isYesterday) {
      return 'Yesterday';
    } else {
      return completionDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      });
    }
  };

  const toggleTaskCompletion = async (taskId: string, isCompleted: boolean, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const updates = { completed_at: isCompleted ? null : new Date().toISOString() };
      const { error } = await supabase.from('tasks').update(updates).eq('id', taskId).eq('user_id', userId);
      if (error) throw error;
      loadTasks();
    } catch (err: any) {
      console.error('Error updating task completion:', err);
      setError(err.message || 'Failed to update task');
    }
  };

  const openDeleteConfirmDialog = (task: Task, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmDeleteTaskId(task.id);
    setTaskToDeleteName(task.description);
  };

  const performDeleteTask = async () => {
    if (!confirmDeleteTaskId) return;
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', confirmDeleteTaskId).eq('user_id', userId);
      if (error) throw error;
      loadTasks();
    } catch (err: any) {
      console.error('Error deleting task:', err);
      setError(err.message || 'Failed to delete task');
    } finally {
      setConfirmDeleteTaskId(null);
      setTaskToDeleteName(undefined);
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      if (taskFilter === 'all') return true;
      if (taskFilter === 'complete') return task.completed_at !== null;
      if (taskFilter === 'incomplete') return task.completed_at === null;
      return true;
    });
  }, [tasks, taskFilter]);

  const openTasksCount = useMemo(() => {
    return tasks.filter(task => task.completed_at === null).length;
  }, [tasks]);

  const renderTaskItem = (task: Task, isCompleted: boolean = false) => {
    const overdue = !isCompleted && isTaskOverdue(task);

    return (
      <DashboardListItem
        key={task.id}
        onClick={() => handleTaskClick(task)}
        leadingAccessory={(
          <div className="mr-0">
            <button
              className={`w-5 h-5 rounded-full border flex items-center justify-center hover:bg-gray-100 transition-colors ${isCompleted ? 'bg-blue-500 border-blue-500' : 'border-gray-300'
                }`}
              onClick={(e) => toggleTaskCompletion(task.id, isCompleted, e)}
              title={isCompleted ? "Mark as incomplete" : "Mark as complete"}
            >
              {isCompleted && (
                <Check className="w-3 h-3 text-white" />
              )}
            </button>
          </div>
        )}
        title={task.description}
        className={`${isCompleted ? 'opacity-70' : ''} group`}
        subtitle={task.project_name || undefined}
        statusBadge={overdue ? (
          <span className="px-1.5 py-0.5 text-[10px] font-semibold text-red-700 bg-red-100 rounded-full leading-none">
            OVERDUE
          </span>
        ) : null}
        trailingActions={(
          <button
            onClick={(e) => openDeleteConfirmDialog(task, e)}
            className="text-gray-500 hover:text-red-600 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
            title="Delete task"
          >
            <Trash2 size={16} />
          </button>
        )}
      >
        {isCompleted ? (
          <div className="text-xs text-gray-500 mt-0.5">
            Completed {formatCompletionDate(task)}
          </div>
        ) : (task.due_date || task.due_time) && (
          <div className={`text-xs mt-0.5 flex items-center ${overdue ? 'text-red-500' : 'text-gray-500'}`}>
            <Clock size={14} className={`mr-1 ${overdue ? 'text-red-500' : 'text-gray-500'}`} />
            {formatTaskDueDate(task)}
            {task.due_time && (
              <span className="ml-1">at {formatTaskDueTime(task)}</span>
            )}
          </div>
        )}
      </DashboardListItem>
    );
  };

  const renderTaskTableRow = (task: Task, isCompleted: boolean = false) => {
    const overdue = !isCompleted && isTaskOverdue(task);
    return (
      <div
        key={task.id}
        className="grid grid-cols-[auto_3fr_1.5fr_1fr_auto_1.5fr_auto] items-center gap-x-4 px-3 py-3.5 hover:bg-gray-50 border-b border-gray-200 cursor-pointer last:border-b-0"
        onClick={() => handleTaskClick(task)}
      >
        {/* Checkbox */}
        <div className="flex justify-center">
          <button
            className={`w-5 h-5 rounded-full border flex items-center justify-center hover:bg-gray-100 transition-colors ${isCompleted ? 'bg-blue-600 border-blue-600' : 'border-gray-300'
              }`}
            onClick={(e) => toggleTaskCompletion(task.id, isCompleted, e)}
            title={isCompleted ? "Mark as incomplete" : "Mark as complete"}
          >
            {isCompleted && (
              <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
            )}
          </button>
        </div>

        {/* Description */}
        <div className="min-w-0 flex items-center">
          <span className={`text-sm ${isCompleted ? 'line-through text-gray-400' : 'text-gray-700'} break-words`}>
            {task.description}
          </span>
          {overdue && (
            <span className="ml-2 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 bg-red-100 rounded-full leading-none">
              OVERDUE
            </span>
          )}
        </div>

        {/* Due Date */}
        <div className={`text-sm ${overdue && !isCompleted ? 'text-red-500' : 'text-gray-600'} text-left whitespace-nowrap`}>
          {formatTaskDueDate(task)}
        </div>

        {/* Due Time */}
        <div className="text-sm text-gray-600 text-left whitespace-nowrap">{formatTaskDueTime(task)}</div>

        {/* Reminder */}
        <div className="text-sm text-gray-400 flex justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
          </svg>
        </div>

        {/* Project */}
        <div className="text-sm text-gray-600 truncate text-left whitespace-nowrap" title={task.project_name || 'Type a project name'}>
          {task.project_name || <span className="text-gray-400">Type a project name</span>}
        </div>

        {/* Delete Button */}
        <div className="flex justify-center">
          <button
            onClick={(e) => openDeleteConfirmDialog(task, e)}
            className="text-gray-400 hover:text-red-600 p-1 transition-colors"
            title="Delete task"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      id="tasks-section"
      className={`bg-white rounded-lg ${displayMode === 'widget' ? 'p-4 h-[400px] flex flex-col shadow-sm' : 'p-0'}`}
    >
      {displayMode === 'widget' && (
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-medium flex items-center gap-1">
            Tasks
            <InfoIconWithTooltip tooltipText="A quick overview of your tasks. Filter by status or create new tasks." />
          </h2>
          <div className="flex items-center gap-3">
            <div className="border border-gray-200 rounded-md overflow-hidden flex text-sm">
              {['all', 'incomplete', 'complete'].map((filter, idx) => (
                <button
                  key={filter}
                  className={`px-3 py-1 transition-colors ${taskFilter === filter ? 'bg-gray-100 font-medium text-gray-800' : 'bg-white hover:bg-gray-50 text-gray-600'
                    } ${idx > 0 ? 'border-l border-gray-200' : ''}`}
                  onClick={() => setTaskFilter(filter as 'all' | 'incomplete' | 'complete')}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
            <TextButton onClick={handleAddTaskLinkClick}>+ Task</TextButton>
          </div>
        </div>
      )}

      {/* Combined Filter, Open Tasks, and new Add Task Button display for page mode */}
      {displayMode === 'page' && (
        <div className="flex justify-between items-center p-4 border-b border-gray-200">
          {/* Left side: Open tasks and Filters */}
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
              <span>Open tasks</span>
              <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-semibold rounded-md">{openTasksCount}</span>
            </div>
            <div className="flex items-center gap-0.5 border border-gray-300 rounded-md overflow-hidden text-sm">
              {['all', 'incomplete', 'complete'].map((filter, idx) => (
                <button
                  key={filter}
                  className={`px-3 py-1.5 transition-colors ${taskFilter === filter ? 'bg-gray-100 font-medium text-gray-800' : 'bg-white hover:bg-gray-50 text-gray-600'
                    } ${idx > 0 ? 'border-l border-gray-300' : ''}`}
                  onClick={() => setTaskFilter(filter as 'all' | 'incomplete' | 'complete')}
                >
                  {filter.charAt(0).toUpperCase() + filter.slice(1)}
                </button>
              ))}
            </div>
          </div>
          {/* Right side: Add Task Button for page mode */}
          <button
            onClick={handleAddTaskLinkClick}
            className="bg-black text-white px-3 py-1.5 rounded-md text-xs uppercase font-semibold hover:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-gray-800 focus:ring-opacity-50 whitespace-nowrap"
          >
            Add Task
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-8 flex-grow">
          <Spinner size="h-8 w-8" />
          <div className="text-center mt-2 text-gray-500">Loading tasks...</div>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-8 flex-grow">
          <div className="text-center text-red-500">{error}</div>
          <TextButton className="mt-2" onClick={() => loadTasks()}>Try again</TextButton>
        </div>
      ) : (
        <div className={`flex flex-col ${displayMode === 'widget' ? 'flex-grow min-h-0' : ''}`}>
          {displayMode === 'page' && (
            <div className="grid grid-cols-[auto_3fr_1.5fr_1fr_auto_1.5fr_auto] gap-x-4 px-3 pt-3 pb-2 border-b border-gray-200 bg-white sticky top-0 z-10">
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider"></div> {/* Checkbox Col Header */}
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider">Description</div>
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider text-left flex items-center whitespace-nowrap">
                Due Date
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 ml-1 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 9l4-4 4 4m0 6l-4 4-4-4" /></svg>
              </div>
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider text-left whitespace-nowrap">Due Time</div>
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider text-center">Reminder</div>
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider text-left flex items-center whitespace-nowrap">
                Project
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 ml-1 text-gray-400" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
              </div>
              <div className="text-xs font-medium text-gray-400 uppercase tracking-wider text-center"></div> {/* Actions Col Header */}
            </div>
          )}
          {filteredTasks.length > 0 ? (
            <div className={`${displayMode === 'widget' ? 'space-y-2 overflow-y-auto pr-1 flex-grow' : ''}`}>
              {filteredTasks.map(task =>
                displayMode === 'page'
                  ? renderTaskTableRow(task, task.completed_at !== null)
                  : renderTaskItem(task, task.completed_at !== null)
              )}
            </div>
          ) : (
            // Empty State Implementation - *Only for widget mode*
            displayMode === 'widget' ? (
              <div className={`flex flex-col items-center justify-center py-8 flex-grow`}>
                <EmptyState
                  icon={<NoTasksIcon />}
                  description={"You have no tasks yet."}
                />
              </div>
            ) : (
              // Page mode: Render nothing or a minimal message if needed (currently renders nothing)
              // You might want to add a simple message within the table structure here later
              null
            )
          )}
        </div>
      )}

      <AnimatePresence>
        {showTaskPopup && (
          <NewTaskPopup
            onClose={() => setShowTaskPopup(false)}
            onSuccess={() => {
              setShowTaskPopup(false);
              loadTasks();
            }}
            initialTask={selectedTask ? {
              id: selectedTask.id,
              description: selectedTask.description,
              project_id: selectedTask.project_id === null ? undefined : selectedTask.project_id,
              due_date: selectedTask.due_date === null ? undefined : selectedTask.due_date,
              due_time: selectedTask.due_time === null ? undefined : selectedTask.due_time,
              reminder_minutes: selectedTask.reminder_minutes === null ? undefined : selectedTask.reminder_minutes,
              // project_name, created_at, updated_at, completed_at, user_id are not part of NewTaskPopup initialTask type
            } : undefined}
          />
        )}
      </AnimatePresence>

      <ConfirmDeleteDialog
        isOpen={!!confirmDeleteTaskId}
        onClose={() => {
          setConfirmDeleteTaskId(null);
          setTaskToDeleteName(undefined);
        }}
        onConfirm={performDeleteTask}
        itemName={taskToDeleteName}
        title="Delete Task"
        message={
          <p className="mb-4 text-sm text-gray-600">
            Are you sure you want to delete the task: <span className="font-semibold">{taskToDeleteName || 'this task'}</span>?
            This action cannot be undone.
          </p>
        }
      />

      {displayMode === 'widget' && (
        <TextButton
          onClick={() => window.location.href = '/tasks'}
          className="mt-4 text-sm self-start"
        >
          Go to tasks →
        </TextButton>
      )}
    </div>
  );
}; 