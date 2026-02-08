import React from 'react';
import { PipelineStages } from './PipelineStages';
import { PipelineLeads } from './PipelineLeads';
import { PipelineTable } from './PipelineTable';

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

interface PipelineBoardProps {
  pipelineData: PipelineData;
  leadCount: number;
  leadSubmissions: any[];
  handleLeadRowClick: (lead: Lead) => void;
  handleProjectRowClick: (projectId: string) => void;
}

export const PipelineBoard: React.FC<PipelineBoardProps> = ({
  pipelineData,
  leadCount,
  leadSubmissions,
  handleLeadRowClick,
  handleProjectRowClick
}) => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Projects</h1>
          <div className="flex items-center gap-4">
            <button className="flex items-center gap-2 text-gray-700">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M20 12V5C20 3.89543 19.1046 3 18 3H6C4.89543 3 4 3.89543 4 5V19C4 20.1046 4.89543 21 6 21H18C19.1046 21 20 20.1046 20 19V16"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 11L20 11"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M17 8L20 11L17 14"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Import data
            </button>
            <div className="relative">
              <button className="bg-black text-white px-6 py-2 rounded-lg font-medium flex items-center">
                CREATE NEW
                <svg
                  className="w-5 h-5 ml-2"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M6 9L12 15L18 9"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="px-6">
          <div className="flex space-x-4">
            <button className="py-4 px-2 border-b-2 border-blue-600 font-medium text-blue-600 flex items-center">
              <svg
                className="w-5 h-5 mr-2"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M3 12L5 10M5 10L12 3L19 10M5 10V20C5 20.5523 5.44772 21 6 21H9M19 10L21 12M19 10V20C19 20.5523 18.5523 21 18 21H15M9 21C9.55228 21 10 20.5523 10 20V16C10 15.4477 10.4477 15 11 15H13C13.5523 15 14 15.4477 14 16V20C14 20.5523 14.4477 21 15 21M9 21H15"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Main view
            </button>
            <button className="py-4 px-2 text-gray-500 flex items-center">
              <svg
                className="w-5 h-5 mr-2"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 4V20M4 12H20"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Setup alert */}
      <div className="px-6 py-4">
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-center justify-between">
          <div className="flex items-center">
            <div className="mr-6">
              <img
                src="https://placehold.co/80x80/FDE68A/000000.png?text=📍"
                alt="Map icon"
                className="w-20 h-20"
              />
            </div>
            <div>
              <h2 className="text-xl font-medium mb-1">
                Just in case—here's your HoneyBook setup hub
              </h2>
              <p className="text-gray-700">
                Follow this step-by-step guide to get set up for success on
                HoneyBook.
              </p>
              <button className="mt-3 bg-black text-white px-4 py-2 rounded font-medium">
                GO TO SETUP HUB
              </button>
            </div>
          </div>
          <button className="text-gray-500">
            <svg
              className="w-6 h-6"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M6 18L18 6M6 6L18 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Pipeline controls */}
      <div className="px-6 py-4 flex justify-between">
        <div>
          {/* Tab buttons for Opportunities/Projects */}
          <div className="bg-indigo-100 p-1 rounded-lg inline-flex">
            <button className="py-1 px-4 rounded-md text-indigo-700">
              Opportunities
            </button>
            <button className="bg-indigo-200 py-1 px-4 rounded-md text-indigo-700 font-medium">
              Projects
            </button>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <button className="flex items-center text-gray-700 font-medium">
            <svg
              className="w-5 h-5 mr-2"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M3 4H21M3 12H21M3 20H21"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
            Customize pipeline
          </button>
          <button className="flex items-center text-gray-700 font-medium">
            <svg
              className="w-5 h-5 mr-2"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M21 12L13 12M21 6L3 6M21 18L3 18"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M13 9L10 12L13 15"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Filter
          </button>
        </div>
      </div>

      {/* Pipeline Stages */}
      <PipelineStages leadCount={leadCount} />

      {/* Pipeline Leads */}
      <PipelineLeads 
        leads={pipelineData.leads} 
        handleLeadRowClick={handleLeadRowClick} 
      />

      {/* Pipeline Table */}
      <PipelineTable 
        handleProjectRowClick={handleProjectRowClick} 
      />
    </div>
  );
}; 