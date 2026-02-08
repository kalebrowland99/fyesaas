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

// Import the new menu component
import FileActionsMenu from './FileActionsMenu';

// Define props for the FileTableRow component
interface FileTableRowProps {
  file: FileTypes.FileItem;
  activeTab: FileTypes.TabOption;
  signingUrl: string | null;
  fileLinkCopyStatus: 'idle' | 'copied' | 'error';
  signingLinkCopyStatus: 'idle' | 'copied' | 'error';
  isMenuOpen: boolean;
  isStripeInvoice: boolean;

  // New props for portal dropdown
  dropdownPosition: { top: number; left: number; width: number } | null;
  portalDropdownRef: React.RefObject<HTMLDivElement | null>;
  dropdownTriggerRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;

  onCopyUrl: (url: string | undefined, id: string, type: 'file' | 'signing') => void;
  onToggleMenu: (id: string) => void;
  onAction: (action: string, fileId: string) => void;
}

const FileTableRow: React.FC<FileTableRowProps> = ({
  file,
  activeTab,
  signingUrl,
  fileLinkCopyStatus,
  signingLinkCopyStatus,
  isMenuOpen,
  isStripeInvoice,
  dropdownPosition,
  portalDropdownRef,
  dropdownTriggerRefs,
  onCopyUrl,
  onToggleMenu,
  onAction
}) => {
  const showSigningLinkCopyButton = !!signingUrl;

  return (
    <tr key={file.id} className="hover:bg-gray-50">
      <td className="px-4 py-3 text-sm font-medium">
        {/* Name rendering logic - REMOVED anchor tags and icon */}
        {file.file_name}
      </td>
      <td className="px-4 py-3 text-sm text-center">
        {/* Action Icons */} 
        <div className="inline-flex items-center justify-center">
          {file.file_url && (
              <a href={file.file_url} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-blue-600 w-10 h-10 flex items-center justify-center" title="View/Open"> 
                <ExternalLinkIcon className="h-4 w-4" /> 
              </a>
          )}
          {file.file_url && !file.is_stripe_product && !file.is_questionnaire_form && (
              <a href={file.file_url} download={file.file_name} className="text-gray-500 hover:text-blue-600 w-10 h-10 flex items-center justify-center" title="Download"> 
                <DownloadIcon className="h-4 w-4" /> 
              </a>
          )}
          {file.file_url && (
              <button onClick={() => onCopyUrl(file.file_url, file.id, 'file')} className={`text-gray-500 hover:text-blue-600 relative w-10 h-10 flex items-center justify-center ${fileLinkCopyStatus === 'copied' ? 'text-green-600' : fileLinkCopyStatus === 'error' ? 'text-red-600' : ''}`} title="Copy File Link">
                  {fileLinkCopyStatus === 'copied' ? <ClipboardCheckIcon className="h-4 w-4" /> : <CopyIcon className="h-4 w-4" />} 
                  {(fileLinkCopyStatus === 'copied' || fileLinkCopyStatus === 'error') && (
                      <span className={`absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 text-white text-xs px-2 py-1 rounded whitespace-nowrap ${fileLinkCopyStatus === 'error' ? 'bg-red-600' : 'bg-black'}`}>{fileLinkCopyStatus === 'copied' ? 'File Link Copied!' : 'Error!'}</span>
                  )}
              </button>
          )}
          {showSigningLinkCopyButton && (
              <button onClick={() => onCopyUrl(signingUrl, file.id, 'signing')} className={`text-gray-500 hover:text-blue-600 relative w-10 h-10 flex items-center justify-center ${signingLinkCopyStatus === 'copied' ? 'text-green-600' : signingLinkCopyStatus === 'error' ? 'text-red-600' : ''}`} title="Copy Signing Link">
                  {signingLinkCopyStatus === 'copied' ? <ClipboardCheckIcon className="h-4 w-4" /> : <LinkIcon className="h-4 w-4" />} 
                   {(signingLinkCopyStatus === 'copied' || signingLinkCopyStatus === 'error') && (
                      <span className={`absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 text-white text-xs px-2 py-1 rounded whitespace-nowrap ${signingLinkCopyStatus === 'error' ? 'bg-red-600' : 'bg-black'}`}>{signingLinkCopyStatus === 'copied' ? 'Signing Link Copied!' : 'Error!'}</span>
                  )}
              </button>
          )}
        </div>
      </td>
      <td className="px-4 py-3 text-sm">{file.sent}</td>
      <td className="px-4 py-3">
        {/* Status Badge */} 
        <span className={`px-2 py-1 text-xs rounded ${ 
          file.status === 'PAID' ? 'bg-green-100 text-green-600' :
          file.status === 'OVERDUE' ? 'bg-red-100 text-red-600' :
          file.status === 'ACTIVE' || file.status === 'PUBLISHED' ? 'bg-green-100 text-green-600' :
          file.status === 'DRAFT' ? 'bg-yellow-100 text-yellow-600' :
          'bg-blue-100 text-blue-600'
        }`}> 
          {file.status || 'SENT'}
        </span>
      </td>
      <td className="px-4 py-3 text-sm">
        {/* Description/Clients Column */} 
        {(activeTab === 'services' || activeTab === 'questionnaires') && file.description 
          ? (file.description.length > 50 
              ? `${file.description.substring(0, 50)}...` 
              : file.description)
          : (file.clients || '—')}
      </td>
      <td className="px-4 py-3 text-sm">
        {/* Tags/Type/Project Column */} 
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
      </td>
      {/* Price Column */} 
      {(activeTab === 'invoices' || activeTab === 'services') && (
        <td className="px-4 py-3 text-sm text-right">
          {file.amount !== undefined && file.currency ? 
            formatCurrency(file.amount, file.currency) : '—'}
        </td>
      )}
      {/* Actions Menu Column */} 
      <td className="px-4 py-3 text-center w-10 relative">
        <button 
          ref={(el) => {
            // Store the ref for this specific trigger button
            if (dropdownTriggerRefs) { // Ensure dropdownTriggerRefs is passed
              if (el) dropdownTriggerRefs.current[file.id] = el;
              else delete dropdownTriggerRefs.current[file.id];
            }
          }}
          className="text-gray-400 hover:text-gray-600 p-1 rounded hover:bg-gray-100"
          onClick={(e) => {
              e.stopPropagation();
              onToggleMenu(file.id);
          }}
        >
        <MoreVerticalIcon className="h-5 w-5" />
        </button>

        {/* Render FileActionsMenu component conditionally */} 
        {isMenuOpen && dropdownPosition && (
           <FileActionsMenu 
              fileId={file.id}
              portalDropdownRef={portalDropdownRef}
              dropdownPosition={dropdownPosition}
              isStripeInvoice={isStripeInvoice}
              onAction={onAction}
           />
        )}
      </td>
    </tr>
  );
};

export default FileTableRow; 