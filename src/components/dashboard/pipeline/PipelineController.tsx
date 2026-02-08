import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { PipelineBoard } from './PipelineBoard';
import { supabase } from '../../../lib/supabase';
import { User } from '../../../types';
import Spinner from '../../common/Spinner';

interface Lead {
  id: string;
  name: string;
  status: string;
  date: string;
}

interface PipelineData {
  stageId: string;
  leads: Lead[];
}

interface PipelineControllerProps {
  user: User | null;
  leadCount: number | null;
  leadSubmissions: any[];
}

export const PipelineController: React.FC<PipelineControllerProps> = ({
  user,
  leadCount,
  leadSubmissions
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [pipelineData, setPipelineData] = useState<PipelineData | null>(null);
  
  // Get query parameters for pipeline view
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const stageId = params.get("initialStageId");
    if (stageId) {
      // In a real app, you would fetch the leads for this pipeline stage
      setPipelineData({
        stageId,
        leads: [
          {
            id: "1",
            name: "[Sample] Haley Simmons",
            status: "New",
            date: new Date().toISOString(),
          } as Lead,
          {
            id: "2",
            name: "Jane Smith",
            status: "New",
            date: new Date().toISOString(),
          } as Lead,
        ],
      });
    }
  }, []);

  // Generate a unique pipeline ID for this user based on their ID or timestamp
  const generatePipelineId = () => {
    // If user exists, use their ID as part of the pipeline ID
    if (user?.id) {
      return `${user.id.substring(0, 8)}${Date.now()
        .toString(16)
        .substring(0, 8)}`;
    }
    // Fallback to just timestamp
    return Date.now().toString(16).substring(0, 16);
  };

  // Navigate to the pipeline with the user's leads
  const goToInquiries = () => {
    const pipelineId = generatePipelineId();

    // Use a URL structure similar to HoneyBook but point to the local app
    // This maintains the structure but uses our local app's pipeline route
    window.location.href = `/pipeline/?initialStageId=${pipelineId}`;
  };

  // Navigate to form builder with HoneyBook-like URL structure
  const goToFormBuilder = () => {
    navigate('/form-builder');
  };

  // Add this function to handle row clicks in the Dashboard component
  const handleProjectRowClick = (projectId: string) => {
    const eventId = projectId || Date.now().toString(16);
    const workspaceId = `${eventId}w${Date.now().toString(16).substring(0, 4)}`;
    navigate(`/app/event/${eventId}/workspace/${workspaceId}/activity`);
  };

  // Add an additional function to handle lead row clicks from the black tab section
  const handleLeadRowClick = (lead: Lead) => {
    // Navigate to project workspace page with HoneyBook-like URL structure
    const eventId = lead.id || "1";
    const workspaceId = `${eventId}w${Date.now().toString(16).substring(0, 4)}`;
    navigate(`/app/event/${eventId}/workspace/${workspaceId}/activity`);
  };

  if (!pipelineData) {
    // Loading state or no pipeline data
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <Spinner size="h-10 w-10" />
        <span className="mt-3 text-xl font-medium text-gray-700">
          Loading pipeline...
        </span>
      </div>
    );
  }

  return (
    <PipelineBoard
      pipelineData={pipelineData}
      leadCount={leadCount || 0}
      leadSubmissions={leadSubmissions}
      handleLeadRowClick={handleLeadRowClick}
      handleProjectRowClick={handleProjectRowClick}
    />
  );
}; 