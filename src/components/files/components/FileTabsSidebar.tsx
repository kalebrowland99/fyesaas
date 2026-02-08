import React from 'react';
import {
  FileIcon, 
  FileTextIcon, 
  FileCheckIcon, 
  ReceiptIcon, 
  ClipboardListIcon,
  TagIcon
} from 'lucide-react';
import * as FileTypes from '../types'; // Assuming types are in ../types

// Define props for the FileTabsSidebar component
// Update TabOption type to exclude 'all'
type TabOption = Exclude<FileTypes.TabOption, 'all'>;

interface FileTabsSidebarProps {
  activeTab: TabOption;
  onTabChange: (tab: TabOption) => void;
}

// Define tab configurations, removing 'All'
const TABS: { id: TabOption; name: string; icon: React.ElementType }[] = [
  { id: 'contracts', name: 'Contracts', icon: FileTextIcon }, 
  { id: 'invoices', name: 'Invoices', icon: ReceiptIcon },
  { id: 'services', name: 'Services', icon: TagIcon }, 
  { id: 'questionnaires', name: 'Questionnaires', icon: ClipboardListIcon },
  // { id: 'all', name: 'All Files', icon: FileIcon }, // Removed All Files
];

const FileTabsSidebar: React.FC<FileTabsSidebarProps> = ({ activeTab, onTabChange }) => {
  return (
    <div className="w-48 bg-white border-r border-gray-200 flex-shrink-0"> {/* Added flex-shrink-0 */}
      <ul className="py-2">
        {TABS.map((tab) => (
          <li 
            key={tab.id}
            className={`flex items-center px-4 py-2 cursor-pointer ${activeTab === tab.id ? 'bg-gray-100 font-medium' : 'hover:bg-gray-50'}`}
            onClick={() => onTabChange(tab.id)} // Call prop with the tab key
          >
            <tab.icon className="h-5 w-5 mr-3 text-gray-600" />
            <span>{tab.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FileTabsSidebar; 