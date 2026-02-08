import React from 'react';
import { User } from '../../../types';
import { WorkspaceView } from './WorkspaceView';

interface WorkspaceControllerProps {
  user: User | null;
  tab?: string;
}

export const WorkspaceController: React.FC<WorkspaceControllerProps> = ({
  user,
  tab = 'activity'
}) => {
  return (
    <WorkspaceView 
      user={user}
      tab={tab}
    />
  );
}; 