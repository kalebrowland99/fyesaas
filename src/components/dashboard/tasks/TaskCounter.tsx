import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../../../lib/supabase';

interface TaskCounterProps {
  userId?: string;
  initialCount?: number;
  onCountChange?: (count: number) => void;
  isParentLoading?: boolean;
}

export const TaskCounter: React.FC<TaskCounterProps> = ({
  userId,
  initialCount = 0,
  onCountChange,
  isParentLoading = false
}) => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [internalLoading, setInternalLoading] = useState(true);

  const loadTasks = async () => {
    if (!userId) {
      setTasks([]);
      setInternalLoading(false);
      if (onCountChange) onCountChange(0);
      return;
    }
    try {
      setInternalLoading(true);
      const { data, error } = await supabase
        .from('tasks')
        .select('id, completed_at')
        .eq('user_id', userId);
      
      if (error) throw error;
      const currentTasks = data || [];
      setTasks(currentTasks);
      const openCount = currentTasks.filter(task => task.completed_at === null).length;
      if (onCountChange) onCountChange(openCount);

    } catch (err) {
      console.error('Error loading tasks for counter:', err);
      setTasks([]);
      if (onCountChange) onCountChange(0);
    } finally {
      setInternalLoading(false);
    }
  };

  useEffect(() => {
    if (!isParentLoading) {
      loadTasks();
    }
  }, [userId, isParentLoading]);

  useEffect(() => {
    const handleTaskUpdate = () => {
      if (!isParentLoading) loadTasks();
    };
    window.addEventListener('taskUpdate', handleTaskUpdate);
    return () => {
      window.removeEventListener('taskUpdate', handleTaskUpdate);
    };
  }, [isParentLoading]);

  const openTasksCount = useMemo(() => {
    if (isParentLoading) return initialCount;
    return tasks.filter(task => task.completed_at === null).length;
  }, [tasks, isParentLoading, initialCount]);

  return (
    <div className="text-3xl font-semibold">
      {openTasksCount}
    </div>
  );
}; 