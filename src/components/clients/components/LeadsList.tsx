import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { formatDate, getLeadName, getLeadEmail, getLeadPhone } from '../utils';
import { MainTab } from '../types'; // For setActiveMainTab prop type
import EmptyState from '../../common/EmptyState';
import { NoLeadsIcon } from '../icons';
import Spinner from '../../common/Spinner';
import LeadDetailModal from './LeadDetailModal'; // Assuming we create this for viewing all submission data

interface LeadsListProps {
  setActiveMainTab: (tab: MainTab) => void;
  setIsModalOpen: (isOpen: boolean) => void;
  leadSubmissionsData?: any[]; // Optional: Data passed from parent
  loadingLeads?: boolean;      // Optional: Loading state from parent
  leadsError?: string | null;  // Optional: Error state from parent
  isReadOnly?: boolean; // Added isReadOnly prop
  hideTitle?: boolean; // Added hideTitle prop
  searchQuery?: string; // Add searchQuery prop
}

const LeadsList: React.FC<LeadsListProps> = ({ 
  setActiveMainTab, 
  setIsModalOpen, 
  leadSubmissionsData,
  loadingLeads,
  leadsError, 
  isReadOnly = false, // Default to false
  hideTitle = false, // Default to false
  searchQuery = '', // Default to empty string
}) => {
  // Internal state for when component fetches its own data
  const [internalLeadSubmissions, setInternalLeadSubmissions] = useState<any[]>([]);
  const [internalLoading, setInternalLoading] = useState(true);
  const [internalError, setInternalError] = useState<string | null>(null); // Added internal error state
  const [selectedLeadDetails, setSelectedLeadDetails] = useState<any | null>(null);
  const [isLeadDetailModalOpen, setIsLeadDetailModalOpen] = useState(false);

  const [expandedSubmissions, setExpandedSubmissions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchLeadFormsAndSubmissions = async () => {
      try {
        setInternalLoading(true);
        setInternalError(null);
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError || !userData?.user?.id) {
          setInternalError(userError?.message || 'User not found');
          setInternalLoading(false);
          return;
        }
        const { data: formsData, error: formsError } = await supabase
          .from('forms')
          .select('id, name') // Select name here for easier access later
          .eq('user_id', userData.user.id)
          .eq('form_type', 'lead')
          .order('updated_at', { ascending: false });
        if (formsError) throw formsError;
        if (!formsData || formsData.length === 0) {
          setInternalLeadSubmissions([]);
          setInternalLoading(false);
          return;
        }
        const formIds = formsData.map(form => form.id);
        const { data: submissionsData, error: submissionsError } = await supabase
          .from('form_submissions')
          .select('*, forms:form_id(name)') // Keep for compatibility if needed, or adjust
          .in('form_id', formIds)
          .order('created_at', { ascending: false });
        if (submissionsError) throw submissionsError;
        setInternalLeadSubmissions(submissionsData || []);
      } catch (error: any) {
        console.error('Error fetching lead submissions:', error);
        setInternalError(error.message || 'Failed to fetch submissions');
        setInternalLeadSubmissions([]);
      } finally {
        setInternalLoading(false);
      }
    };

    // Only fetch if data is not provided via props
    if (leadSubmissionsData === undefined) {
      fetchLeadFormsAndSubmissions();
    }
  }, [leadSubmissionsData]); // Re-run if leadSubmissionsData prop changes (e.g., from undefined to an array)

  const toggleSubmissionExpanded = (submissionId: string) => {
    setExpandedSubmissions(prev => ({
      ...prev,
      [submissionId]: !prev[submissionId]
    }));
  };

  const handleViewDetails = (submissionData: any) => {
    setSelectedLeadDetails(submissionData);
    setIsLeadDetailModalOpen(true);
  };

  // Determine effective loading and error states
  const isLoading = leadSubmissionsData !== undefined ? loadingLeads : internalLoading;
  const currentError = leadSubmissionsData !== undefined ? leadsError : internalError;
  let displaySubmissions = leadSubmissionsData !== undefined ? leadSubmissionsData : internalLeadSubmissions;

  if (searchQuery && searchQuery.trim() !== '') {
    const lowercasedQuery = searchQuery.toLowerCase().trim();
    displaySubmissions = displaySubmissions.filter(submission => {
      const leadName = getLeadName(submission.submission_data)?.toLowerCase();
      const leadEmail = getLeadEmail(submission.submission_data)?.toLowerCase();
      const formName = submission.forms?.name?.toLowerCase();
      return (
        (leadName && leadName.includes(lowercasedQuery)) ||
        (leadEmail && leadEmail.includes(lowercasedQuery)) ||
        (formName && formName.includes(lowercasedQuery))
      );
    });
  }

  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-12 min-h-[150px]">
        <Spinner size="h-12 w-12" />
      </div>
    );
  }

  if (currentError) { // Display error if there is one
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center text-red-600">
        <p>Error: {currentError}</p>
      </div>
    );
  }

  // If data is provided by parent and it's empty, show a simple message (no buttons)
  if (leadSubmissionsData !== undefined && displaySubmissions.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <EmptyState 
          icon={<NoLeadsIcon />}
          description={searchQuery ? `No leads found matching "${searchQuery}".` : "No leads found in this view."}
        />
      </div>
    );
  }

  // If data is fetched internally and it's empty, show the original empty state with buttons
  if (leadSubmissionsData === undefined && displaySubmissions.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <EmptyState 
          icon={<NoLeadsIcon />}
          description={searchQuery ? `No leads found matching "${searchQuery}".` : "No leads yet. Start capturing leads with forms or add them manually."}
        />
        {!isReadOnly && !searchQuery && (
          <div className="flex justify-center space-x-3 mt-6">
            <button 
              onClick={() => setActiveMainTab('lead-forms')}
              className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 flex items-center"
            >
              Create Lead Form
            </button>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-700 flex items-center"
            >
              Add Contact
            </button>
          </div>
        )}
      </div>
    );
  }

  // Render the list of submissions
  return (
    <div className="bg-white rounded-lg shadow-sm">
      {!hideTitle && (
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="text-lg font-semibold">Lead Submissions ({displaySubmissions.length})</h3>
          {/* Add any top-level actions for leads list here if needed */}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Name</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Email</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Phone</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Source Form</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Date Submitted</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {displaySubmissions.map(submission => {
              const isExpanded = expandedSubmissions[submission.id] || false;
              const leadName = getLeadName(submission.submission_data);
              const leadEmail = getLeadEmail(submission.submission_data);
              const leadPhone = getLeadPhone(submission.submission_data);
              const formName = submission.forms?.name || 'Unknown Form';
              
              return (
                <tr key={submission.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{leadName || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{leadEmail || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{leadPhone || 'N/A'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{formName}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-500">{formatDate(submission.created_at)}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => handleViewDetails(submission.submission_data)}
                        className="text-gray-500 hover:text-blue-600 transition-colors"
                        title="View Details"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      </button>
                      {!isReadOnly && (
                        <button
                          onClick={() => setIsModalOpen(true)}
                          className="text-gray-500 hover:text-green-600 transition-colors"
                          title="Add as Contact"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                          </svg>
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
      {selectedLeadDetails && (
        <LeadDetailModal 
          isOpen={isLeadDetailModalOpen} 
          onClose={() => setIsLeadDetailModalOpen(false)} 
          submissionData={selectedLeadDetails} 
        />
      )}
    </div>
  );
};

export default LeadsList; 