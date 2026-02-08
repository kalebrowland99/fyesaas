import React from 'react';

interface Lead {
  id: string;
  name: string;
  status: string;
  date: string;
}

interface PipelineLeadsProps {
  leads: Lead[];
  handleLeadRowClick: (lead: Lead) => void;
}

export const PipelineLeads: React.FC<PipelineLeadsProps> = ({ leads, handleLeadRowClick }) => {
  if (!leads || leads.length === 0) {
    return null;
  }

  return (
    <div className="mt-2 px-6 py-2 mb-4">
      <div className="bg-white rounded-md border border-gray-200 overflow-hidden">
        <div className="py-2 px-4 bg-gray-50 border-b border-gray-200 font-medium">
          New Leads
        </div>
        <div>
          {leads.map((lead: Lead) => (
            <div
              key={lead.id}
              className="border-b border-gray-200 p-4 hover:bg-gray-50 cursor-pointer flex items-center"
              onClick={() => handleLeadRowClick(lead)}
            >
              <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 mr-3">
                {lead.name.charAt(0)}
              </div>
              <div>
                <div className="font-medium">{lead.name}</div>
                <div className="text-sm text-gray-500">
                  {lead.status} •{" "}
                  {new Date(lead.date).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}; 