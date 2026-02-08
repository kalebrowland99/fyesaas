import React from 'react';
import { ProjectFile, CopyStatus } from '../types';
import { formatFileSize } from '../utils';
import { Link } from 'react-router-dom';
import Button from '../../../common/Button';
import TextButton from '../../../common/TextButton';
import {
    FileText,
    File,
    ExternalLink,
    Download,
    Copy,
    Link2,
    ClipboardCheck,
    Plus
} from 'lucide-react';
import Spinner from '../../../common/Spinner';

interface FilesTabProps {
    projectId: string;
    projectFiles: ProjectFile[];
    isLoadingFiles: boolean;
    fileError: string | null;
    copiedFileId: string | null;
    signingLinkCopyStatus: Record<string, CopyStatus>;
    signingUrlMap: Map<string, string>;
    copyFileUrl: (fileUrl: string, fileId: string) => void;
    fetchAndCopySigningUrl: (contractId: string) => Promise<void>;
}

const FilesTab: React.FC<FilesTabProps> = ({
    projectId,
    projectFiles,
    isLoadingFiles,
    fileError,
    copiedFileId,
    signingLinkCopyStatus,
    signingUrlMap,
    copyFileUrl,
    fetchAndCopySigningUrl
}) => {
    // Function to get file icon based on type/category
    const getFileIcon = (file: ProjectFile) => {
        if (file.file_category === 'contract' || file.file_type === 'application/pdf') {
            return <FileText className="w-5 h-5 text-red-500" />;
        }
        return <File className="w-5 h-5 text-blue-500" />;
    };

    return (
        <div className="bg-white rounded-lg p-6 shadow">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-gray-800">Project Files</h2>
                <TextButton
                    onClick={() => window.location.href = `/projects/${projectId}/contract-builder`}
                    className="flex items-center text-sm"
                >
                    <Plus className="w-3 h-3 mr-1" />
                    New Contract
                </TextButton>
            </div>

            {fileError && (
                <div className="mb-4 p-3 bg-red-50 text-red-600 rounded-md">{fileError}</div>
            )}

            {isLoadingFiles ? (
                <div className="flex justify-center my-8">
                    <Spinner size="h-8 w-8" />
                </div>
            ) : projectFiles.length === 0 ? (
                <div className="text-center py-8">
                    <p className="text-gray-500 mb-4">No files uploaded yet.</p>
                    <Button
                        variant="primary"
                        onClick={() => window.location.href = `/projects/${projectId}/contract-builder`}
                    >
                        <span className="flex items-center justify-center">
                            <FileText className="w-4 h-4 mr-2" />
                            Create Contract
                        </span>
                    </Button>
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full bg-white">
                        <thead>
                            <tr className="bg-gray-100 text-gray-600 text-left text-sm">
                                <th className="py-2 px-3 font-medium">File</th>
                                <th className="py-2 px-3 font-medium">Type</th>
                                <th className="py-2 px-3 font-medium">Signatures</th>
                                <th className="py-2 px-3 font-medium">Size</th>
                                <th className="py-2 px-3 font-medium">Date</th>
                                <th className="py-2 px-3 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="text-gray-600 text-sm">
                            {projectFiles.map(file => {
                                // Determine copy status for this specific signing link
                                const currentCopyStatus = signingLinkCopyStatus[file.id] || 'idle';
                                // Check if a signing URL exists in the map for this contract file
                                const signingUrl = file.file_category === 'contract' ? signingUrlMap.get(file.id) : null;
                                const showSigningLinkCopyButton = !!signingUrl;

                                return (
                                    <tr key={file.id} className="border-t border-gray-100 hover:bg-gray-50">
                                        {/* File Name */}
                                        <td className="py-3 px-3">
                                            <div className="flex items-center">
                                                {getFileIcon(file)}
                                                <span className="ml-2 font-medium">{file.file_name}</span>
                                            </div>
                                        </td>
                                        {/* Type */}
                                        <td className="py-3 px-3">
                                            {file.file_category === 'contract' ? 'Contract' : file.file_type.split('/')[1]?.toUpperCase() || file.file_type}
                                        </td>
                                        {/* Signatures Status */}
                                        <td className="py-3 px-3">
                                            {file.file_category === 'contract' ? (
                                                <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${file.signatureStatus === '2/2 Signed' ? 'bg-green-100 text-green-700' : file.signatureStatus === '1/2 Sent' ? 'bg-blue-100 text-blue-700' : file.signatureStatus === 'Draft' ? 'bg-yellow-100 text-yellow-700' : file.signatureStatus === 'Cancelled' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`}>
                                                    {file.signatureStatus || '-'}
                                                </span>
                                            ) : <span className="text-gray-400">N/A</span>}
                                        </td>
                                        {/* Size */}
                                        <td className="py-3 px-3">{file.file_size > 0 ? formatFileSize(file.file_size) : '-'}</td>
                                        {/* Date */}
                                        <td className="py-3 px-3">{new Date(file.created_at).toLocaleDateString()}</td>
                                        {/* Actions */}
                                        <td className="py-3 px-3">
                                            <div className="flex items-center space-x-3">
                                                {/* View Link */}
                                                <a href={file.file_url} target="_blank" rel="noopener noreferrer" className="text-gray-500 hover:text-blue-600 transition-colors" title="View File">
                                                    <ExternalLink className="w-4 h-4" />
                                                </a>
                                                {/* Download Link */}
                                                <a href={file.file_url} download={file.file_name} className="text-gray-500 hover:text-blue-600 transition-colors" title="Download File">
                                                    <Download className="w-4 h-4" />
                                                </a>
                                                {/* Copy File URL - Conditionally Rendered */}
                                                {file.file_url && (
                                                    <button
                                                        onClick={() => copyFileUrl(file.file_url, file.id)}
                                                        className={`text-gray-500 hover:text-blue-600 transition-colors focus:outline-none relative ${copiedFileId === file.id ? 'text-green-600' : ''}`}
                                                        title="Copy File Link"
                                                    >
                                                        <Copy className="w-4 h-4" />
                                                        {copiedFileId === file.id && (
                                                            <span className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 bg-black text-white text-xs px-2 py-1 rounded whitespace-nowrap">Copied!</span>
                                                        )}
                                                    </button>
                                                )}

                                                {/* Conditionally Render Copy Signing Link Button */}
                                                {showSigningLinkCopyButton && (
                                                    <button
                                                        onClick={() => fetchAndCopySigningUrl(file.id)}
                                                        disabled={currentCopyStatus === 'copying'}
                                                        className={`text-gray-500 hover:text-blue-600 transition-colors focus:outline-none relative disabled:opacity-50 disabled:cursor-wait ${currentCopyStatus === 'copied' ? 'text-green-600' : currentCopyStatus === 'error' ? 'text-red-600' : ''}`}
                                                        title={currentCopyStatus === 'error' ? 'Error copying link' : "Copy Signing Link"}
                                                    >
                                                        {currentCopyStatus === 'copied' ? (
                                                            <ClipboardCheck className="w-4 h-4" />
                                                        ) : currentCopyStatus === 'copying' ? (
                                                            <Spinner size="h-3 w-3" />
                                                        ) : (
                                                            <Link2 className="w-4 h-4" />
                                                        )}
                                                        {(currentCopyStatus === 'copied' || currentCopyStatus === 'error') && (
                                                            <span className={`absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 text-white text-xs px-2 py-1 rounded whitespace-nowrap ${currentCopyStatus === 'error' ? 'bg-red-600' : 'bg-black'}`}>
                                                                {currentCopyStatus === 'copied' ? 'Signing Link Copied!' : 'Error!'}
                                                            </span>
                                                        )}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default FilesTab; 