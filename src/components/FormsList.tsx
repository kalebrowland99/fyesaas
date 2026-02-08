import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { format } from 'date-fns';
import SurveySubmissionsList from './SurveySubmissionsList';
import Spinner from './common/Spinner';
import Button from './common/Button';
import TextButton from './common/TextButton';
import Modal from './common/Modal';
import ConfirmDeleteDialog from './common/ConfirmDeleteDialog';
import { Plus, Edit, Eye, Link2, Check, ListChecks, Trash2 } from 'lucide-react';

interface Form {
  id: string;
  name: string;
  json_data: string;
  user_id: string;
  created_at: string;
  updated_at: string | null;
  is_published: boolean;
  form_type?: 'contact' | 'lead' | 'questionnaire';
}

const FormsList = () => {
  const navigate = useNavigate();
  const [forms, setForms] = useState<Form[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [selectedFormId, setSelectedFormId] = useState<string | null>(null);
  const [showSubmissions, setShowSubmissions] = useState(false);
  const [copySuccess, setCopySuccess] = useState<string | null>(null);
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [confirmDeleteFormId, setConfirmDeleteFormId] = useState<string | null>(null);
  const [formToDeleteName, setFormToDeleteName] = useState<string | undefined>(undefined);

  // Get current user and fetch forms on mount
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) {
          console.error('Error fetching user:', error);
          return;
        }

        if (data?.user?.id) {
          setUserId(data.user.id);
          fetchForms(data.user.id);
        } else {
          navigate('/login');
        }
      } catch (error) {
        console.error('Error in fetchUser:', error);
        setLoading(false);
      }
    };

    fetchUser();
  }, [navigate]);

  // Fetch user's forms
  const fetchForms = async (uid: string) => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('forms')
        .select('*')
        .eq('user_id', uid)
        .order('updated_at', { ascending: false });

      if (error) {
        throw error;
      }

      if (data) {
        console.log(`Found ${data.length} forms`);
        setForms(data);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error fetching forms:', error);
      setLoading(false);
    }
  };

  // Navigate to create a new form
  const handleCreateNewForm = (formType: 'contact' | 'lead' | 'questionnaire') => {
    const timestamp = Date.now();
    if (formType === 'lead') {
      navigate(`/lead-form-builder?new=${timestamp}`);
    } else if (formType === 'contact') {
      navigate(`/contact-form-builder?new=${timestamp}`);
    } else if (formType === 'questionnaire') {
      navigate(`/questionnaire-form-builder?new=${timestamp}`);
    } else {
      navigate(`/form-builder?new=${timestamp}&type=${formType}`);
    }
  };

  // Navigate to edit an existing form
  const handleEditForm = (form: Form) => {
    if (form.form_type === 'lead') {
      navigate(`/lead-form-builder/${form.id}`);
    } else if (form.form_type === 'contact') {
      navigate(`/contact-form-builder/${form.id}`);
    } else if (form.form_type === 'questionnaire') {
      navigate(`/questionnaire-form-builder/${form.id}`);
    } else {
      navigate(`/form-builder/${form.id}`);
    }
  };

  // View a form's public page
  const handleViewForm = (formId: string) => {
    window.open(`/public/${formId}`, '_blank');
  };

  // Copy form link to clipboard
  const handleCopyLink = (formId: string) => {
    const formUrl = `${window.location.origin}/public/${formId}`;

    // Use clipboard API to copy the URL
    navigator.clipboard.writeText(formUrl)
      .then(() => {
        setCopySuccess(formId);
        // Reset the success message after 2 seconds
        setTimeout(() => {
          setCopySuccess(null);
        }, 2000);
      })
      .catch(err => {
        console.error('Failed to copy URL: ', err);
        alert('Failed to copy form link. Please try again.');
      });
  };

  // Open delete confirmation dialog
  const openDeleteFormDialog = (form: Form) => {
    setConfirmDeleteFormId(form.id);
    setFormToDeleteName(form.name);
  };

  // Perform form deletion
  const performDeleteForm = async () => {
    if (!confirmDeleteFormId) return;
    try {
      const { error } = await supabase
        .from('forms')
        .delete()
        .eq('id', confirmDeleteFormId);

      if (error) {
        throw error;
      }

      if (userId) {
        fetchForms(userId);
      }
    } catch (error) {
      console.error('Error deleting form:', error);
      alert('Failed to delete form. Please try again.'); // Consider using toast notifications
    } finally {
      setConfirmDeleteFormId(null);
      setFormToDeleteName(undefined);
    }
  };

  // Toggle form submissions view
  const handleToggleSubmissions = (formId: string) => {
    if (selectedFormId === formId && showSubmissions) {
      // Close submissions
      setShowSubmissions(false);
      setSelectedFormId(null);
    } else {
      // Open submissions for this form
      setSelectedFormId(formId);
      setShowSubmissions(true);
    }
  };

  // Show form type selection modal
  const openFormTypeModal = () => {
    setShowTypeModal(true);
  };

  // Format date for display
  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'MMM d, yyyy h:mm a');
    } catch (e) {
      return 'Invalid date';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center p-12 h-screen">
        <Spinner size="h-12 w-12" />
        <p className="mt-2 text-gray-600">Loading forms...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-6xl">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Forms</h1>
        <Button
          variant="primary"
          onClick={openFormTypeModal}
        >
          <span className="flex items-center">
            <Plus className="w-5 h-5 mr-2" />
            Create New Form
          </span>
        </Button>
      </div>

      {forms.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center">
          <svg className="h-16 w-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <h3 className="text-lg font-medium mb-2">No forms yet</h3>
          <p className="text-gray-600 mb-4">Create your first form to get started.</p>
          <Button
            variant="primary"
            onClick={openFormTypeModal}
            className="mx-auto"
          >
            <span className="flex items-center">
              <Plus className="w-5 h-5 mr-2" />
              Create Form
            </span>
          </Button>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Form Name
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Last Updated
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {forms.map((form) => (
                <React.Fragment key={form.id}>
                  <tr className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {form.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${form.form_type === 'lead'
                        ? 'bg-blue-100 text-blue-800'
                        : form.form_type === 'contact'
                          ? 'bg-green-100 text-green-800'
                          : form.form_type === 'questionnaire'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                        {form.form_type ? form.form_type.charAt(0).toUpperCase() + form.form_type.slice(1) : 'General'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(form.updated_at || form.created_at)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${form.is_published ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                        {form.is_published ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 flex space-x-2">
                      {/* Edit Button */}
                      <div className="relative group">
                        <TextButton
                          onClick={() => handleEditForm(form)}
                          className="text-gray-700 hover:text-gray-900 p-1"
                        >
                          <Edit className="w-5 h-5" />
                        </TextButton>
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1.5 bg-black text-white text-xs rounded-md shadow-lg whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity duration-300 z-10">
                          Edit Form
                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-black" />
                        </div>
                      </div>

                      {/* View Button */}
                      <div className="relative group">
                        <TextButton
                          onClick={() => handleViewForm(form.id)}
                          className="text-gray-700 hover:text-gray-900 p-1"
                        >
                          <Eye className="w-5 h-5" />
                        </TextButton>
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1.5 bg-black text-white text-xs rounded-md shadow-lg whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity duration-300 z-10">
                          View Form
                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-black" />
                        </div>
                      </div>

                      {/* Copy Link Button */}
                      <div className="relative group">
                        <TextButton
                          onClick={() => handleCopyLink(form.id)}
                          className={`${copySuccess === form.id ? 'text-green-600' : 'text-gray-700 hover:text-gray-900'} p-1 relative`}
                        >
                          {copySuccess === form.id ? (
                            <Check className="w-5 h-5" />
                          ) : (
                            <Link2 className="w-5 h-5" />
                          )}
                        </TextButton>
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1.5 bg-black text-white text-xs rounded-md shadow-lg whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity duration-300 z-10">
                          {copySuccess === form.id ? 'Copied!' : 'Copy Form Link'}
                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-black" />
                        </div>
                      </div>

                      {/* Submissions Button */}
                      <div className="relative group">
                        <TextButton
                          onClick={() => handleToggleSubmissions(form.id)}
                          className={`${selectedFormId === form.id && showSubmissions ? 'text-gray-900 font-semibold' : 'text-gray-700 hover:text-gray-900'} p-1`}
                        >
                          <ListChecks className="w-5 h-5" />
                        </TextButton>
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1.5 bg-black text-white text-xs rounded-md shadow-lg whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity duration-300 z-10">
                          {`${selectedFormId === form.id && showSubmissions ? 'Hide' : 'Show'} Submissions`}
                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-black" />
                        </div>
                      </div>

                      {/* Delete Button */}
                      <div className="relative group">
                        <TextButton
                          onClick={() => openDeleteFormDialog(form)}
                          className="text-gray-700 hover:text-gray-900 p-1"
                        >
                          <Trash2 className="w-5 h-5" />
                        </TextButton>
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-1.5 bg-black text-white text-xs rounded-md shadow-lg whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-opacity duration-300 z-10">
                          Delete Form
                          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-black" />
                        </div>
                      </div>
                    </td>
                  </tr>
                  {selectedFormId === form.id && showSubmissions && (
                    <tr>
                      <td colSpan={4} className="px-6 py-4">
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
      )}

      {/* Form Type Selection Modal */}
      <Modal
        isOpen={showTypeModal}
        onClose={() => setShowTypeModal(false)}
        title="Choose Form Type"
        footer={
          <div className="flex justify-end">
            <Button variant="secondary" onClick={() => setShowTypeModal(false)}>
              Cancel
            </Button>
          </div>
        }
      >
        <p className="text-gray-600 mb-6">Select the type of form you want to create</p>
        <div className="grid gap-4">
          <Button
            variant="secondary"
            onClick={() => {
              setShowTypeModal(false);
              handleCreateNewForm('lead');
            }}
            className="flex items-center p-4 border border-gray-300 rounded-md hover:bg-blue-50 hover:border-blue-300 transition-colors w-full !justify-start !text-gray-800"
          >
            <div className="rounded-full bg-blue-100 p-2 mr-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <div className="text-left">
              <div className="font-medium">Lead Form</div>
              <div className="text-sm text-gray-500">Create a form to capture potential clients</div>
            </div>
          </Button>

          <Button
            variant="secondary"
            onClick={() => {
              setShowTypeModal(false);
              handleCreateNewForm('contact');
            }}
            className="flex items-center p-4 border border-gray-300 rounded-md hover:bg-green-50 hover:border-green-300 transition-colors w-full !justify-start !text-gray-800"
          >
            <div className="rounded-full bg-green-100 p-2 mr-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="text-left">
              <div className="font-medium">Contact Form</div>
              <div className="text-sm text-gray-500">Create a general contact or inquiry form</div>
            </div>
          </Button>

          <Button
            variant="secondary"
            onClick={() => {
              setShowTypeModal(false);
              handleCreateNewForm('questionnaire');
            }}
            className="flex items-center p-4 border border-gray-300 rounded-md hover:bg-purple-50 hover:border-purple-300 transition-colors w-full !justify-start !text-gray-800"
          >
            <div className="rounded-full bg-purple-100 p-2 mr-3">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div className="text-left">
              <div className="font-medium">Questionnaire Form</div>
              <div className="text-sm text-gray-500">Create a comprehensive client questionnaire</div>
            </div>
          </Button>
        </div>
      </Modal>

      <ConfirmDeleteDialog
        isOpen={!!confirmDeleteFormId}
        onClose={() => setConfirmDeleteFormId(null)}
        onConfirm={performDeleteForm}
        itemName={formToDeleteName || 'this form'}
      />
    </div>
  );
};

export default FormsList; 