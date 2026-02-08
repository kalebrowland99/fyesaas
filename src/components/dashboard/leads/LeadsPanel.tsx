import React from 'react';
import { useNavigate } from 'react-router-dom';
import EmptyState from '../../common/EmptyState';
import { NoLeadsIcon } from '../icons';
import TextButton from '../../common/TextButton';
import InfoIconWithTooltip from '../../common/InfoIconWithTooltip';
import DashboardListItem from '../../common/DashboardListItem';

interface PanelItem {
  id: string;
  title: string;
  type: string;
  timestamp: string;
  formName?: string;
}

interface LeadsPanelProps {
  activityItems: PanelItem[];
}

const LeadsPanel: React.FC<LeadsPanelProps> = ({ activityItems }) => {
  const navigate = useNavigate();

  const navigateToItem = (item: PanelItem) => {
    if (item.type === 'Project') {
      navigate(`/projects/${item.id}`);
    } else if (item.type === 'Client') {
      navigate(`/clients?clientId=${item.id}`);
    } else if (item.type === 'lead' || item.type === 'contact' || item.type === 'questionnaire' || item.type === 'Form') {
      navigate('/clients');
    } else {
      console.warn('Unknown item type for navigation:', item.type);
      navigate('/dashboard');
    }
  };

  return (
    <div id="activity-panel" className="bg-white rounded-md shadow-sm p-4 flex flex-col">
      <div className="flex justify-between items-center mb-3 flex-shrink-0">
        <h2 className="text-lg font-medium flex items-center gap-1">
          Leads
          <InfoIconWithTooltip tooltipText="Shows recent form submissions, projects, and clients." />
        </h2>
        <TextButton onClick={() => navigate('/lead-form-builder')}>
          + New Lead Form
        </TextButton>
      </div>

      <div className="flex-grow overflow-y-auto pr-1">
        {activityItems.length > 0 ? (
          <div className="space-y-2">
            {activityItems.map((item) => (
              <DashboardListItem
                key={`${item.type}-${item.id}`}
                title={item.title}
                subtitle={(item.type === 'lead' || item.type === 'contact' || item.type === 'questionnaire' || item.type === 'Form') && item.formName ? `From: ${item.formName}` : undefined}
                date={new Date(item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                onClick={() => navigateToItem(item)}
                className="group bg-white hover:bg-gray-50 rounded-md shadow-xs border border-gray-200"
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full">
            <EmptyState
              icon={<NoLeadsIcon />}
              description="No recent activity yet."
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default LeadsPanel; 