import React from 'react';
import {
  ExternalLinkIcon,
  DownloadIcon,
  CopyIcon,
  ClipboardCheckIcon,
  LinkIcon,
  TagIcon,
  ClipboardListIcon,
  MoreVerticalIcon,
  EyeIcon,
  SettingsIcon,
  PencilIcon,
  Trash2Icon
} from 'lucide-react';
import * as FileTypes from '../types';
import { formatCurrency } from '../../../lib/stripe'; // Adjust path as needed
import Spinner from '../../common/Spinner';

// Import the new row component
import FileTableRow from './FileTableRow';
import EmptyState from '../../common/EmptyState'; // Import EmptyState

// Define props for the FileTable component
interface FileTableProps {
  files: FileTypes.FileItem[];
  activeTab: FileTypes.TabOption;
  isLoading: boolean;
  error: string | null;
  signingUrlMap: Map<string, string>;
  fileLinkCopyStatus: Record<string, 'idle' | 'copied' | 'error'>;
  signingLinkCopyStatus: Record<string, 'idle' | 'copied' | 'error'>;
  activeDropdownId: string | null;
  dropdownPosition: { top: number; left: number; width: number } | null;
  portalDropdownRef: React.RefObject<HTMLDivElement | null>;
  dropdownTriggerRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
  emptyStateConfig: {
    icon: React.ReactNode;
    description: string;
    buttonText?: React.ReactNode;
    onButtonClick?: () => void;
  };
  isMobileView: boolean; // Add isMobileView prop
  onCopyUrl: (url: string | undefined, id: string, type: 'file' | 'signing') => void;
  onToggleMenu: (id: string) => void;
  onAction: (action: string, fileId: string) => void;
}

const FileTable: React.FC<FileTableProps> = ({
  files,
  activeTab,
  isLoading,
  error,
  signingUrlMap,
  fileLinkCopyStatus,
  signingLinkCopyStatus,
  activeDropdownId,
  dropdownPosition,
  portalDropdownRef,
  dropdownTriggerRefs,
  emptyStateConfig,
  isMobileView, // Destructure the new prop
  onCopyUrl,
  onToggleMenu,
  onAction
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-md p-8 flex justify-center">
        <Spinner size="h-8 w-8" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-md p-4 text-red-500">
        {error}
      </div>
    );
  }

  // Empty state
  if (files.length === 0) {
    return (
      <div className="bg-white rounded-md p-6">
        <EmptyState
          icon={emptyStateConfig.icon}
          description={emptyStateConfig.description}
          buttonText={emptyStateConfig.buttonText}
          onButtonClick={emptyStateConfig.onButtonClick}
        />
      </div>
    );
  }

  // Mobile view - card-based layout
  if (isMobileView) {
    return (
      <div className="space-y-3">
        {files.map((file) => (
          <div key={file.id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
            {/* Card Header with Name and More Options */}
            <div className="flex justify-between items-center p-3 border-b border-gray-100">
              <h3 className="font-medium text-gray-900 truncate pr-2">{file.file_name}</h3>
              <button
                ref={(el) => {
                  if (dropdownTriggerRefs) {
                    if (el) dropdownTriggerRefs.current[file.id] = el;
                    else delete dropdownTriggerRefs.current[file.id];
                  }
                }}
                className="text-gray-400 hover:text-gray-600 p-1.5 -mr-1 rounded hover:bg-gray-100 flex-shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleMenu(file.id);
                }}
              >
                <MoreVerticalIcon className="h-5 w-5" />
              </button>
              
              {/* Render actions menu */}
              {activeDropdownId === file.id && dropdownPosition && (
                <FileActionsMenu 
                  fileId={file.id}
                  portalDropdownRef={portalDropdownRef}
                  dropdownPosition={dropdownPosition}
                  isStripeInvoice={!!file.is_stripe_invoice}
                  onAction={onAction}
                />
              )}
            </div>
            
            {/* Card Content - Status */}
            <div className="p-3 flex flex-col space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Status</span>
                <span className={`px-2 py-1 text-xs rounded ${ 
                  file.status === 'PAID' ? 'bg-green-100 text-green-600' :
                  file.status === 'OVERDUE' ? 'bg-red-100 text-red-600' :
                  file.status === 'ACTIVE' || file.status === 'PUBLISHED' ? 'bg-green-100 text-green-600' :
                  file.status === 'DRAFT' ? 'bg-yellow-100 text-yellow-600' :
                  'bg-blue-100 text-blue-600'
                }`}> 
                  {file.status || 'SENT'}
                </span>
              </div>
              
              {/* Date */}
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Date</span>
                <span className="text-sm">{file.sent}</span>
              </div>
              
              {/* Price (for invoices and services) */}
              {(activeTab === 'invoices' || activeTab === 'services') && file.amount !== undefined && (
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Price</span>
                  <span className="text-sm font-medium">
                    {file.amount !== undefined && file.currency ? 
                      formatCurrency(file.amount, file.currency) : '—'}
                  </span>
                </div>
              )}
              
              {/* Client/Description */}
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">
                  {(activeTab === 'services' || activeTab === 'questionnaires') ? 'Description' : 'Client'}
                </span>
                <span className="text-sm truncate max-w-[60%] text-right">
                  {(activeTab === 'services' || activeTab === 'questionnaires') && file.description 
                    ? (file.description.length > 30 
                        ? `${file.description.substring(0, 30)}...` 
                        : file.description)
                    : (file.clients || '—')}
                </span>
              </div>
              
              {/* Project/Type */}
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">
                  {activeTab === 'services' ? 'Type' : 
                   activeTab === 'questionnaires' ? 'Type' : 'Project'}
                </span>
                <span className="text-sm">
                  {activeTab === 'services' && file.is_stripe_product ? (
                    <div className="flex items-center">
                      <TagIcon className="h-4 w-4 mr-1 text-gray-400" />
                      <span>Service</span>
                    </div>
                  ) : activeTab === 'questionnaires' && file.is_questionnaire_form ? (
                    <div className="flex items-center">
                      <ClipboardListIcon className="h-4 w-4 mr-1 text-purple-400" />
                      <span>Form</span>
                    </div>
                  ) : (
                    file.project || '—'
                  )}
                </span>
              </div>
            </div>
            
            {/* Card Footer - Actions */}
            <div className="px-3 py-3 bg-gray-50 flex items-center justify-center">
              <div className="flex items-center justify-between w-full">
                {file.file_url && (
                  <div className="flex justify-center">
                    <a href={file.file_url} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-blue-600 w-10 h-10 flex items-center justify-center" title="View/Open">
                      <ExternalLinkIcon className="h-5 w-5" />
                    </a>
                  </div>
                )}
                {file.file_url && !file.is_stripe_product && !file.is_questionnaire_form && (
                  <div className="flex justify-center">
                    <a href={file.file_url} download={file.file_name} className="text-gray-500 hover:text-blue-600 w-10 h-10 flex items-center justify-center" title="Download">
                      <DownloadIcon className="h-5 w-5" />
                    </a>
                  </div>
                )}
                {file.file_url && (
                  <div className="flex justify-center">
                    <button 
                      onClick={() => onCopyUrl(file.file_url, file.id, 'file')} 
                      className={`text-gray-500 hover:text-blue-600 relative w-10 h-10 flex items-center justify-center ${fileLinkCopyStatus[file.id] === 'copied' ? 'text-green-600' : fileLinkCopyStatus[file.id] === 'error' ? 'text-red-600' : ''}`}
                      title="Copy File Link"
                    >
                      {fileLinkCopyStatus[file.id] === 'copied' ? <ClipboardCheckIcon className="h-5 w-5" /> : <CopyIcon className="h-5 w-5" />}
                    </button>
                  </div>
                )}
                {signingUrlMap.get(file.id) && (
                  <div className="flex justify-center">
                    <button 
                      onClick={() => onCopyUrl(signingUrlMap.get(file.id), file.id, 'signing')} 
                      className={`text-gray-500 hover:text-blue-600 relative w-10 h-10 flex items-center justify-center ${signingLinkCopyStatus[file.id] === 'copied' ? 'text-green-600' : signingLinkCopyStatus[file.id] === 'error' ? 'text-red-600' : ''}`}
                      title="Copy Signing Link"
                    >
                      {signingLinkCopyStatus[file.id] === 'copied' ? <ClipboardCheckIcon className="h-5 w-5" /> : <LinkIcon className="h-5 w-5" />}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Desktop view - table layout
  return (
    <table className="w-full bg-white border rounded-md">
      <thead className="bg-gray-50 text-gray-600 text-xs uppercase">
        <tr>
          <th className="px-4 py-3 text-left">Name</th>
          <th className="px-4 py-3 text-center">Actions</th>
          <th className="px-4 py-3 text-left">Date</th>
          <th className="px-4 py-3 text-left">Status</th>
          <th className="px-4 py-3 text-left">
            {activeTab === 'services' ? 'Description' : 
             activeTab === 'questionnaires' ? 'Description' : 'Clients'}
          </th>
          <th className="px-4 py-3 text-left">
            {activeTab === 'services' ? 'Tags' : 
             activeTab === 'questionnaires' ? 'Type' : 'Project'}
          </th>
          {(activeTab === 'invoices' || activeTab === 'services') && (
            <th className="px-4 py-3 text-right">Price</th>
          )}
          <th className="px-4 py-3 text-center w-10"></th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {files.map((file) => (
           <FileTableRow 
              key={file.id}
              file={file}
              activeTab={activeTab}
              signingUrl={signingUrlMap.get(file.id) || null}
              fileLinkCopyStatus={fileLinkCopyStatus[file.id] || 'idle'}
              signingLinkCopyStatus={signingLinkCopyStatus[file.id] || 'idle'}
              isMenuOpen={activeDropdownId === file.id}
              dropdownPosition={activeDropdownId === file.id ? dropdownPosition : null}
              portalDropdownRef={portalDropdownRef}
              dropdownTriggerRefs={dropdownTriggerRefs}
              isStripeInvoice={!!file.is_stripe_invoice}
              onCopyUrl={onCopyUrl}
              onToggleMenu={onToggleMenu}
              onAction={onAction}
           />
        ))}
      </tbody>
    </table>
  );
};

// Import this directly since it's used in both desktop and mobile views
import FileActionsMenu from './FileActionsMenu';

export default FileTable; 