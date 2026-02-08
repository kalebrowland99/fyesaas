import React from 'react';

interface PipelineTableProps {
  handleProjectRowClick: (projectId: string) => void;
}

export const PipelineTable: React.FC<PipelineTableProps> = ({ handleProjectRowClick }) => {
  return (
    <div className="px-6 py-4">
      <div className="bg-white rounded-t-lg border-t border-x border-gray-200">
        <div className="grid grid-cols-12 py-3 px-4 border-b border-gray-200">
          <div className="col-span-1">
            <input type="checkbox" className="rounded border-gray-300" />
          </div>
          <div className="col-span-3 font-medium text-gray-500">
            PROJECT NAME
          </div>
          <div className="col-span-2 font-medium text-gray-500">
            CONTACT
          </div>
          <div className="col-span-2 font-medium text-gray-500">TYPE</div>
          <div className="col-span-1 font-medium text-gray-500">DATE</div>
          <div className="col-span-1 font-medium text-gray-500">TAGS</div>
          <div className="col-span-2 font-medium text-gray-500">
            LEAD SOURCE
          </div>
        </div>

        {/* Table Row 1 */}
        <div
          className="grid grid-cols-12 py-4 px-4 border-b border-gray-200 items-center hover:bg-[#2a85ff10] transition-colors duration-200 cursor-pointer"
          onClick={() => handleProjectRowClick("kaleb_project")}
        >
          <div className="col-span-1" onClick={(e) => e.stopPropagation()}>
            <input type="checkbox" className="rounded border-gray-300" />
          </div>
          <div className="col-span-3 font-medium">Kaleb's test project</div>
          <div className="col-span-2"></div>
          <div className="col-span-2">Advertising</div>
          <div className="col-span-1">TBD</div>
          <div className="col-span-1"></div>
          <div className="col-span-2">Unknown</div>
          <div
            className="col-span-1 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="text-gray-500">
              <svg
                className="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 12V12.01M12 6V6.01M12 18V18.01"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>

        {/* Table Row 2 */}
        <div
          className="grid grid-cols-12 py-4 px-4 border-b border-gray-200 items-center hover:bg-[#2a85ff10] transition-colors duration-200 cursor-pointer"
          onClick={() => handleProjectRowClick("sample_harper")}
        >
          <div className="col-span-1" onClick={(e) => e.stopPropagation()}>
            <input type="checkbox" className="rounded border-gray-300" />
          </div>
          <div className="col-span-3 font-medium">
            [Sample] Project for Harper Boutique
          </div>
          <div className="col-span-2">[Sample] Sophia Harper</div>
          <div className="col-span-2">Corporate</div>
          <div className="col-span-1">TBD</div>
          <div className="col-span-1">
            <span className="bg-amber-100 text-amber-800 px-2 py-1 rounded text-sm">
              Hot lead
            </span>
          </div>
          <div className="col-span-2">Unknown</div>
          <div
            className="col-span-1 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="text-gray-500">
              <svg
                className="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M12 12V12.01M12 6V6.01M12 18V18.01"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}; 