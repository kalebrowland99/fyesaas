import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';

// Icons used in the design
const CalendarIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
    <path d="M16 2V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M8 2V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3 10H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const PlusIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 5V19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M5 12H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MenuIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M3 12H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3 6H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3 18H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MoreOptionsIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M12 13C12.5523 13 13 12.5523 13 12C13 11.4477 12.5523 11 12 11C11.4477 11 11 11.4477 11 12C11 12.5523 11.4477 13 12 13Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M19 13C19.5523 13 20 12.5523 20 12C20 11.4477 19.5523 11 19 11C18.4477 11 18 11.4477 18 12C18 12.5523 18.4477 13 19 13Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M5 13C5.55228 13 6 12.5523 6 12C6 11.4477 5.55228 11 5 11C4.44772 11 4 11.4477 4 12C4 12.5523 4.44772 13 5 13Z" fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

const LockIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="5" y="11" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="2" />
    <path d="M7 11V7C7 4.23858 9.23858 2 12 2C14.7614 2 17 4.23858 17 7V11" stroke="currentColor" strokeWidth="2" />
  </svg>
);

const PlusButtonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M8 3.33331V12.6666" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3.33337 8H12.6667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

interface Props {
  projectTitle?: string;
  projectType?: string;
}

const ProjectView: React.FC<Props> = ({ 
  projectTitle = "Kaleb's Project", 
  projectType = "Wedding"
}) => {
  const { eventId, workspaceId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('activity');
  
  // Determine active tab based on URL path
  useEffect(() => {
    const path = location.pathname;
    const tabs = ['activity', 'files', 'payments', 'notes', 'details'];
    
    // Extract tab from URL path
    for (const tab of tabs) {
      if (path.includes(`/${tab}`)) {
        setActiveTab(tab);
        return;
      }
    }
    
    // Default to activity if no tab is specified in the URL
    setActiveTab('activity');
  }, [location.pathname]);

  const tabs = [
    { id: 'activity', label: 'Activity' },
    { id: 'files', label: 'Files' },
    { id: 'payments', label: 'Payments' },
    { id: 'notes', label: 'Notes' },
    { id: 'details', label: 'Details' }
  ];

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    // Use dynamic IDs from the URL params
    navigate(`/app/event/${eventId}/workspace/${workspaceId}/${tabId}`);
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      {/* Banner image with project title */}
      <div className="relative h-72 bg-gray-500 overflow-hidden">
        <img 
          src="https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?ixlib=rb-4.0.3&auto=format&fit=crop&w=1350&q=80" 
          alt="Project banner" 
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-black bg-opacity-30">
          <div className="absolute inset-x-0 bottom-0 p-6">
            <h1 className="text-4xl font-bold text-white">{projectTitle}</h1>
            <div className="flex items-center mt-1">
              <span className="text-white mr-1">{projectType}</span>
              <button className="text-white">
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                </svg>
              </button>
              <span className="mx-2 text-gray-300">•</span>
              <span className="text-white">TBD</span>
            </div>
          </div>
        </div>
      </div>
      
      {/* Visible to you bar */}
      <div className="bg-white px-6 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">Visible to you</div>
          
          <div className="flex items-center">
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-medium">
              KR
            </div>
            <div className="ml-2 text-sm">You</div>
            
            <button className="ml-4 w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center">
              <PlusIcon />
            </button>
            <span className="ml-2 text-xs text-gray-500 font-medium">ADD</span>
          </div>
        </div>
      </div>
      
      {/* Tab navigation */}
      <div className="bg-white border-b border-gray-200">
        <div className="flex border-t border-gray-200 px-6">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`py-4 px-2 text-sm font-medium mr-8 ${
                activeTab === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              onClick={() => handleTabClick(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>
      
      {/* Action buttons row */}
      <div className="bg-white border-b border-gray-200 px-6 py-3">
        <div className="flex justify-end space-x-3">
          <button className="flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg bg-white">
            <CalendarIcon />
            <span className="ml-2 font-medium">SCHEDULE</span>
          </button>
          
          <button className="flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg bg-white">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M21 15V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H5C4.46957 21 3.96086 20.7893 3.58579 20.4142C3.21071 20.0391 3 19.5304 3 19V15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 15V3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="ml-2 font-medium">UPLOAD</span>
          </button>
          
          <button className="flex items-center justify-center px-4 py-2 border border-gray-300 rounded-lg bg-black text-white">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M14 2V8H20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 18V12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M9 15H15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="ml-2 font-medium">CREATE FILE</span>
          </button>
        </div>
      </div>
      
      {/* Content area */}
      <div className="flex-1 p-6">
        {/* Activity content */}
        <div className="flex gap-6">
          {/* Left column (activity feed) */}
          <div className="flex-1">
            {/* Message input */}
            <div className="bg-white rounded-xl border border-gray-200 mb-6 overflow-hidden">
              <div className="flex items-center p-5">
                <div className="flex-shrink-0 w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center mr-4">
                  <span className="font-medium text-gray-600">KR</span>
                </div>
                <input 
                  type="text" 
                  placeholder="Send email" 
                  className="flex-1 bg-transparent outline-none text-gray-700"
                />
                <button className="ml-2 text-gray-400">
                  <MoreOptionsIcon />
                </button>
              </div>
            </div>
            
            {/* Activity feed */}
            <div className="mb-6">
              <h2 className="text-sm font-medium text-gray-500 uppercase mb-3">RECENT ACTIVITY</h2>
              
              {/* Calendar entry */}
              <div className="bg-white rounded-xl border border-gray-200 mb-4 overflow-hidden">
                <div className="p-4">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-md bg-gray-100 flex items-center justify-center mr-4">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="2" />
                        <path d="M16 2V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M8 2V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M3 10H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center mb-1">
                        <span className="font-medium text-gray-900">kaleb</span>
                      </div>
                      <div className="text-gray-700">scheduled for Thu, Jan 16, 2025</div>
                    </div>
                    <div className="text-sm text-gray-500">Thu, Jan 16, 2025</div>
                  </div>
                </div>
              </div>
              
              {/* Invoice entry */}
              <div className="bg-white rounded-xl border border-gray-200 mb-4 overflow-hidden">
                <div className="p-4">
                  <div className="flex items-start">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center mr-4">
                      <span className="font-medium text-gray-600">KR</span>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center mb-1">
                        <span className="font-medium text-gray-900">You</span>
                      </div>
                      <div className="text-gray-700">created a draft: Invoice</div>
                      <div className="text-sm text-gray-500 mt-1">Only visible to you</div>
                    </div>
                    <div className="text-sm text-gray-500">Thu, Jan 16, 2025</div>
                  </div>
                </div>
              </div>
              
              {/* Workspace creation notice */}
              <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="p-4">
                  <div className="text-center text-gray-600 text-sm">
                    <p>You can respond to messages here or via email</p>
                    <p>New workspace created by Kaleb Rowland on Fri, Jan 17, 2025</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          
          {/* Right sidebar */}
          <div className="w-80">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
              <div className="p-5">
                <div className="flex items-center mb-3">
                  <LockIcon />
                  <span className="ml-2 text-gray-900 font-medium">Only visible to you</span>
                </div>
                <p className="text-gray-600 text-sm">
                  Private place for you and your internal team to manage this project.
                </p>
              </div>
            </div>
            
            {/* Stage section */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-gray-900 font-medium">Stage</span>
                  <button className="text-indigo-600 font-medium flex items-center">
                    Inquiry
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="ml-1">
                      <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            
            {/* Lead Source section */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-gray-900 font-medium">Lead Source</span>
                  <button className="text-gray-600 flex items-center">
                    Unknown
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="ml-1">
                      <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
            
            {/* Tags section */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-gray-900 font-medium">Tags</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500 text-sm">Add tags...</span>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4 6L8 10L12 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="mt-2">
                  <a href="#" className="text-indigo-600 text-sm">Manage company tags</a>
                </div>
              </div>
            </div>
            
            {/* Time Tracker section */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-gray-900 font-medium">Time Tracker</span>
                  <button className="text-gray-400">
                    <PlusButtonIcon />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Tasks section */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-6">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-gray-900 font-medium">Tasks</span>
                  <button className="text-gray-400">
                    <PlusButtonIcon />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Automations section */}
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <span className="text-gray-900 font-medium">Automations</span>
                  <button className="text-gray-400">
                    <PlusButtonIcon />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectView; 