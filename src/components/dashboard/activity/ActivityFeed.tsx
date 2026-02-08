import React from 'react';
import EmptyState from '../../common/EmptyState';
import { NoActivityIcon } from '../icons';
import InfoIconWithTooltip from '../../common/InfoIconWithTooltip';
import Spinner from '../../common/Spinner';

interface Activity {
  id: string;
  created_at: string;
  activity_type: string;
  description: string;
  project_id?: string;
  is_private?: boolean;
}

interface ActivityFeedProps {
  activities: Activity[];
  isLoading: boolean;
  error: string | null;
  formatDate: (timestamp: string) => string; // Use a more generic name like formatDate
}

const ActivityFeed: React.FC<ActivityFeedProps> = ({ 
  activities, 
  isLoading, 
  error, 
  formatDate 
}) => {

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'invoice_created': return <span title="Invoice">🧾</span>;
      case 'project_created': return <span title="Project">📁</span>;
      case 'client_added': return <span title="Client">👤</span>;
      case 'note_added': return <span title="Note">📝</span>;
      default: return <span title="Activity">🔔</span>;
    }
  };

  return (
    <div
      id="activity-section"
      className="bg-white rounded-md shadow-sm p-4 col-span-1 h-[400px] flex flex-col"
    >
      <div className="flex justify-between items-center mb-4 flex-shrink-0">
        <h2 className="text-lg font-medium flex items-center gap-1">
          Activity
          <InfoIconWithTooltip tooltipText="A summary of recent activities across your projects and account." />
        </h2>
      </div>

      {/* Activity List Area */}
      <div className="flex-grow overflow-y-auto pr-2"> 
        {isLoading ? (
          <div className="py-8 flex flex-col justify-center items-center">
            <Spinner size="h-6 w-6" />
            <span className="mt-2 text-sm text-gray-500">Loading activities...</span>
          </div>
        ) : error ? (
          <div className="py-8 text-center text-red-500">
            {error}
          </div>
        ) : activities.length > 0 ? (
          <div className="space-y-3">
            {activities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center flex-shrink-0 mt-1">
                  {getActivityIcon(activity.activity_type)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-gray-800">
                    {activity.description}
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {formatDate(activity.created_at)} 
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState 
            icon={<NoActivityIcon />}
            description="No recent activity found. Activity will appear here as things happen in your account."
            buttonText="Go to Projects"
            onButtonClick={() => window.location.href = `${window.location.origin}/projects`}
          />
        )}
      </div>
    </div>
  );
};

export default ActivityFeed; 