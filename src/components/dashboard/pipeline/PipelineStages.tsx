import React from 'react';

interface PipelineStagesProps {
  leadCount: number;
}

export const PipelineStages: React.FC<PipelineStagesProps> = ({ leadCount }) => {
  return (
    <div className="px-6 py-2 grid grid-cols-8 gap-4">
      <div className="col-span-1">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-center font-medium text-3xl">3</div>
          <div className="text-center text-gray-500">All</div>
        </div>
      </div>
      <div className="col-span-1">
        <div
          className="bg-black text-white border rounded-lg p-4 cursor-pointer"
        >
          <div className="text-center font-medium text-3xl">{leadCount}</div>
          <div className="text-center">New</div>
        </div>
      </div>
      <div className="col-span-1">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-center font-medium text-3xl">0</div>
          <div className="text-center text-gray-500">Discovery</div>
        </div>
      </div>
      <div className="col-span-1">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-center font-medium text-3xl">0</div>
          <div className="text-center text-gray-500">Proposal</div>
        </div>
      </div>
      <div className="col-span-1">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-center font-medium text-3xl">0</div>
          <div className="text-center text-gray-500">Contract Signed</div>
        </div>
      </div>
      <div className="col-span-1">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-center font-medium text-3xl">1</div>
          <div className="text-center text-gray-500">Kick off 🎉</div>
        </div>
      </div>
      <div className="col-span-1">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-center font-medium text-3xl">0</div>
          <div className="text-center text-gray-500">Onboarding</div>
        </div>
      </div>
      <div className="col-span-1">
        <div className="bg-white border rounded-lg p-4">
          <div className="text-center font-medium text-3xl">0</div>
          <div className="text-center text-gray-500">Planning</div>
        </div>
      </div>
    </div>
  );
}; 