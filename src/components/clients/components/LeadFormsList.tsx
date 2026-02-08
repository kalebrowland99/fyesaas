import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../../lib/supabase';
import { formatDate } from '../utils';
import SurveySubmissionsList from '../../SurveySubmissionsList';
import EmptyState from '../../common/EmptyState';
import { NoLeadFormsIcon } from '../icons';
import Spinner from '../../common/Spinner';

// Note: We might need to pass setActiveMainTab or other props if navigation
// from within this component needs to affect parent state beyond routing.

const LeadFormsList: React.FC = () => {
  const navigate = useNavigate();
  const [leadForms, setLeadForms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFormId, setSelectedFormId] = useState<string | null>(null);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [copySuccess, setCopySuccess] = useState<string | null>(null);
  
  useEffect(() => {
    const fetchLeadForms = async () => {
      try {
        setLoading(true);
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError || !userData?.user?.id) {
          console.error('Error fetching user:', userError);
          setLoading(false);
          return;
        }
        const { data, error } = await supabase
          .from('forms')
          .select('*')
          .eq('user_id', userData.user.id)
          .eq('form_type', 'lead')
          .order('updated_at', { ascending: false });
        if (error) {
          console.error('Error fetching lead forms:', error);
        } else if (data) {
          setLeadForms(data);
        }
        setLoading(false);
      } catch (error) {
        console.error('Error:', error);
        setLoading(false);
      }
    };
    fetchLeadForms();
  }, [navigate]); // navigate is a stable function, but kept for completeness
  
  const handleCreateLeadForm = () => {
    const timestamp = Date.now();
    navigate(`/lead-form-builder?new=${timestamp}`);
  };
  
  const handleEditForm = (formId: string) => {
    navigate(`/lead-form-builder/${formId}`);
  };
  
  const handleViewForm = (formId: string) => {
    window.open(`/public/${formId}`, '_blank');
  };
  
  const handleCopyLink = (formId: string) => {
    const formUrl = `${window.location.origin}/public/${formId}`;
    navigator.clipboard.writeText(formUrl)
      .then(() => {
        setCopySuccess(formId);
        setTimeout(() => setCopySuccess(null), 2000);
      })
      .catch(err => {
        console.error('Failed to copy URL: ', err);
        alert('Failed to copy form link. Please try again.');
      });
  };
  
  const handleDeleteForm = async (formId: string) => {
    if (!confirm('Are you sure you want to delete this form?')) return;
    try {
      const { error } = await supabase.from('forms').delete().eq('id', formId);
      if (error) throw error;
      setLeadForms(leadForms.filter(form => form.id !== formId));
    } catch (error) {
      console.error('Error deleting form:', error);
      alert('Failed to delete form. Please try again.');
    }
  };
  
  const handleToggleSubmissions = (formId: string) => {
    if (selectedFormId === formId && showSubmissions) {
      setShowSubmissions(false);
      setSelectedFormId(null);
    } else {
      setSelectedFormId(formId);
      setShowSubmissions(true);
    }
  };
  
  if (loading) {
    return (
      <div className="flex justify-center items-center p-12">
        <Spinner size="h-12 w-12" />
      </div>
    );
  }
  
  if (leadForms.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <EmptyState 
          icon={<NoLeadFormsIcon />}
          description="No lead forms yet. Create your first lead form to start capturing potential clients."
          buttonText="Create Lead Form"
          onButtonClick={handleCreateLeadForm}
        />
      </div>
    );
  }
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold">Lead Forms</h2>
        <button
          onClick={handleCreateLeadForm}
          className="px-4 py-2 bg-black text-white rounded-md hover:bg-gray-800 flex items-center"
        >
          <svg className="w-5 h-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 00-1 1v5H4a1 1 0 100 2h5v5a1 1 0 102 0v-5h5a1 1 0 100-2h-5V4a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          Create New Form
        </button>
      </div>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Form Name</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Updated</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {leadForms.map((form) => (
              <React.Fragment key={form.id}>
                <tr className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{form.name}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span className="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">Lead</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(form.updated_at || form.created_at)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${form.is_published ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                      {form.is_published ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 flex space-x-4">
                    <button onClick={() => handleEditForm(form.id)} className="text-gray-500 hover:text-blue-600 transition-colors" title="Edit Form">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button onClick={() => handleViewForm(form.id)} className="text-gray-500 hover:text-green-600 transition-colors" title="View Form">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                    </button>
                    <button onClick={() => handleCopyLink(form.id)} className={`${copySuccess === form.id ? 'text-cyan-600' : 'text-gray-500 hover:text-cyan-600'} transition-colors relative`} title="Copy Form Link">
                      {copySuccess === form.id ? <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M5 13l4 4L19 7" /></svg> : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>}
                      {copySuccess === form.id && <span className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-black text-white text-xs py-1 px-2 rounded shadow">Copied!</span>}
                    </button>
                    <button onClick={() => handleToggleSubmissions(form.id)} className={`${selectedFormId === form.id && showSubmissions ? 'text-indigo-700' : 'text-gray-500 hover:text-indigo-600'} transition-colors`} title={`${selectedFormId === form.id && showSubmissions ? 'Hide' : 'Show'} Submissions`}>
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    </button>
                    <button onClick={() => handleDeleteForm(form.id)} className="text-gray-500 hover:text-red-600 transition-colors" title="Delete Form">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </td>
                </tr>
                {selectedFormId === form.id && showSubmissions && (
                  <tr>
                    <td colSpan={5} className="px-6 py-4">
                      <div className="bg-gray-50 p-4 rounded">
                        <SurveySubmissionsList formId={form.id} />
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default LeadFormsList; 