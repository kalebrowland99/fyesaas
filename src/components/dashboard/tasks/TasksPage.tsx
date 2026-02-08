import React, { useEffect, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { TasksManager } from './TasksManager';
import { NewTaskPopup } from './NewTaskPopup';
import { AnimatePresence } from 'framer-motion';
import Spinner from '../../common/Spinner';

const TasksPage: React.FC = () => {
  const [userId, setUserId] = useState<string | undefined>(undefined);
  const [loadingUser, setLoadingUser] = useState(true);

  useEffect(() => {
    const getCurrentUser = async () => {
      setLoadingUser(true);
      try {
        const { data: { user } } = await supabase.auth.getUser();
        setUserId(user?.id);
      } catch (error) {
        console.error('Error fetching user:', error);
      } finally {
        setLoadingUser(false);
      }
    };
    getCurrentUser();
  }, []);

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Task management</h1>
          <p className="text-gray-600 mt-2">
            Track your tasks to see what's due and when, or filter them to get a clearer picture.
          </p>
        </div>
      </div>
      
      {loadingUser ? (
        <div className="flex justify-center items-center py-16">
          <Spinner size="h-10 w-10" />
        </div>
      ) : userId ? (
        <TasksManager userId={userId} displayMode="page" />
      ) : (
        <div className="text-center py-16 text-gray-500">
          Please log in to manage your tasks.
        </div>
      )}
    </div>
  );
};

export default TasksPage; 