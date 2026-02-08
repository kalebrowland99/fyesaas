import React, { useState, useEffect, useCallback, ChangeEvent } from 'react';
import { Client } from '../types/client';
import { ProjectParticipantFormData } from '../types/project';
import { getClients } from '../lib/clientService';
import { addProjectParticipant } from '../lib/participantService';
import Modal from './common/Modal';
import FormInput from './common/FormInput';
import FormButton from './common/FormButton';
import useFormValidation, { ValidationRules } from './common/useFormValidation';
import Spinner from './common/Spinner';

interface ParticipantFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  onSuccess: () => void;
}

// Define the shape of the form data for a new client
type NewClientData = {
  full_name: string;
  email: string;
  phone_number: string; // Keep as string, validation handles format
  website: string;
  organization: string;
  job_title: string;
  mailing_address: string;
  private_comments: string;
};

const initialNewClientFormState: NewClientData = {
  full_name: '',
  email: '',
  phone_number: '',
  website: '',
  organization: '',
  job_title: '',
  mailing_address: '',
  private_comments: ''
};

const ParticipantFormModal: React.FC<ParticipantFormModalProps> = ({
  isOpen,
  onClose,
  projectId,
  onSuccess
}) => {
  const [isNewClient, setIsNewClient] = useState(true);
  const [clients, setClients] = useState<Client[]>([]);
  const [loadingSubmit, setLoadingSubmit] = useState(false);
  const [loadingClients, setLoadingClients] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showMore, setShowMore] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string>('');

  const {
    formData,
    errors,
    touched,
    rules,
    handleChange,
    validateForm,
    resetForm,
    markAsTouched
  } = useFormValidation<NewClientData>(initialNewClientFormState);

  const validationRules: ValidationRules = {
    full_name: [
      rules.required('Full name is required'),
      rules.maxLength(100, 'Name must be less than 100 characters')
    ],
    email: [
      rules.required('Email is required'),
      rules.email('Please enter a valid email address')
    ],
    phone_number: [
      // Optional field, so validation only applies if there's a value
      rules.custom((value) => !value || rules.phone().test(value), 'Please enter a valid phone number (e.g., +1 555 123 4567)')
    ],
    website: [
      // Optional field
      rules.custom((value) => !value || rules.url().test(value), 'Please enter a valid URL (e.g., https://example.com)')
    ],
    private_comments: [
      rules.maxLength(1000, 'Comments must be less than 1000 characters')
    ]
    // selectedClientId validation is handled manually in handleSubmit
  };

  const loadClients = useCallback(async () => {
    setLoadingClients(true);
    setSubmitError(null); // Clear previous errors
    try {
      const { data, error } = await getClients();
      if (error) {
        console.error('Error loading clients:', error);
        setSubmitError('Failed to load clients. Please try again.');
      } else {
        setClients(data || []);
      }
    } catch (err) {
      console.error('Error in loadClients:', err);
      setSubmitError('An unexpected error occurred while loading clients.');
    } finally {
      setLoadingClients(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen && !isNewClient && clients.length === 0) { // Load only if not new and clients aren't loaded
      loadClients();
    }
  }, [isOpen, isNewClient, loadClients, clients.length]);

  const handleActualClose = () => {
    resetForm(initialNewClientFormState);
    setSelectedClientId('');
    setIsNewClient(true); // Reset to default
    setShowMore(false);
    setSubmitError(null);
    setClients([]); // Clear loaded clients to refresh on next open if needed
    setLoadingClients(false);
    onClose(); // Call the original onClose
  };

  // Effect to reset form state when modal is opened
  useEffect(() => {
    if (isOpen) {
      resetForm(initialNewClientFormState);
      setSelectedClientId('');
      setIsNewClient(true);
      setShowMore(false);
      setSubmitError(null);
      // Do not load clients here by default, wait for user to select "Existing client"
    }
  }, [isOpen, resetForm]);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoadingSubmit(true);
    setSubmitError(null);

    let isValid = true;
    if (isNewClient) {
      isValid = validateForm(validationRules);
    } else {
      if (!selectedClientId) {
        setSubmitError('Please select a client from the list.');
        isValid = false;
      }
      // No specific form data validation for existing client, only selection
    }

    if (!isValid) {
      setLoadingSubmit(false);
      return;
    }

    try {
      let participantData: ProjectParticipantFormData;

      if (isNewClient) {
        participantData = {
          project_id: projectId,
          client: { // Nested client object for new client
            full_name: formData.full_name,
            email: formData.email,
            phone_number: formData.phone_number || undefined,
            website: formData.website || undefined,
            organization: formData.organization || undefined,
            job_title: formData.job_title || undefined,
            mailing_address: formData.mailing_address || undefined,
            private_comments: formData.private_comments || undefined
          }
        };
      } else {
        participantData = {
          project_id: projectId,
          client_id: selectedClientId // Direct client_id for existing client
        };
      }

      const { error: submissionError } = await addProjectParticipant(participantData);

      if (submissionError) {
        throw new Error(submissionError.message || 'Failed to add participant');
      }

      onSuccess();
      handleActualClose(); // Use the new closing handler
    } catch (err) {
      console.error('Error adding participant:', err);
      setSubmitError(err instanceof Error ? err.message : 'An unknown error occurred');
    } finally {
      setLoadingSubmit(false);
    }
  };

  const commonInputProps = (fieldName: keyof NewClientData) => ({
    name: fieldName,
    value: formData[fieldName],
    onChange: handleChange as (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void, // Cast for safety, though useFormValidation should provide correct type
    onBlur: () => markAsTouched(fieldName),
    error: errors[fieldName],
    touched: touched[fieldName],
    requirements: validationRules[fieldName]?.map(r => r.message) || [],
    showRequirements: false,
  });

  // Prepare options for the client selection dropdown
  const clientOptions = clients.map(client => ({
    value: client.id,
    label: `${client.full_name} (${client.email || 'No email'})` // Added fallback for email
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleActualClose} // Use the new closing handler
      title="Add Participant to Project"
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {submitError && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 border border-red-300 rounded-md text-sm">
            {submitError}
          </div>
        )}

        {/* Client Type Selection */}
        <fieldset className="flex space-x-4">
          <legend className="sr-only">Client Type</legend>
          <label className="flex items-center cursor-pointer text-sm">
            <input
              type="radio"
              name="clientType"
              value="new"
              checked={isNewClient}
              onChange={() => {
                setIsNewClient(true);
                setSelectedClientId('');
                setSubmitError(null);
                resetForm(initialNewClientFormState);
              }}
              className="mr-2 focus:ring-sky-500 h-4 w-4 text-sky-600 border-gray-300"
            />
            Create new client
          </label>
          <label className="flex items-center cursor-pointer text-sm">
            <input
              type="radio"
              name="clientType"
              value="existing"
              checked={!isNewClient}
              onChange={() => {
                setIsNewClient(false);
                resetForm(initialNewClientFormState); // Clear new client form
                setSubmitError(null);
                if (clients.length === 0) loadClients();
              }}
              className="mr-2 focus:ring-sky-500 h-4 w-4 text-sky-600 border-gray-300"
            />
            Existing client
          </label>
        </fieldset>

        {!isNewClient ? (
          // Existing Client Form
          <div>
            <FormInput
              label="Select Client"
              name="selectedClientId" // Name for the select element itself
              type="select"
              value={selectedClientId}
              onChange={(e) => {
                setSelectedClientId(e.target.value);
                if (e.target.value) setSubmitError(null);
              }}
              options={clientOptions} // Use the options prop
              error={submitError && !selectedClientId ? "Please select a client." : undefined}
              touched={!!submitError}
              required
              disabled={loadingClients}
            // The placeholder "Select an option" is handled by FormInput itself.
            // The explicit <option> children are removed.
            />
            {loadingClients && ( // Keep spinner for loading indication
              <div className="flex items-center text-sm text-gray-500 mt-1">
                <Spinner size="h-4 w-4" />
                <span className="ml-2">Loading clients...</span>
              </div>
            )}
          </div>
        ) : (
          // New Client Form
          <div className="space-y-6">
            <FormInput
              label="Full name"
              {...commonInputProps('full_name')}
              maxLength={100}
              required
              placeholder="Add full name"
              helperText={`${formData.full_name.length}/100`}
            />

            <FormInput
              label="Email address"
              type="email"
              {...commonInputProps('email')}
              required
              placeholder="Add email address"
            />

            <FormInput
              label="Phone number (optional)"
              type="tel"
              {...commonInputProps('phone_number')}
              placeholder="e.g., +1 555 123 4567"
            />

            <FormInput
              label="Website (optional)"
              type="text"
              {...commonInputProps('website')}
              placeholder="e.g., https://example.com"
            />

            <FormInput
              label="Organization (optional)"
              {...commonInputProps('organization')}
              placeholder="Add client's organization"
            />

            <FormInput
              label="Job title (optional)"
              {...commonInputProps('job_title')}
              placeholder="Add job title or role"
            />

            {/* More details section */}
            <div className="pt-2">
              <FormButton
                type="button"
                variant="secondary"
                onClick={() => setShowMore(!showMore)}
                className="text-sm !px-1 !py-1 text-gray-700 hover:text-black flex items-center bg-transparent border-none shadow-none focus:outline-none focus:ring-0"
              >
                <span className="mr-1">More details</span>
                <svg
                  className={`w-4 h-4 transform transition-transform ${showMore ? 'rotate-180' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M19 9l-7 7-7-7"
                  ></path>
                </svg>
              </FormButton>
            </div>

            {showMore && (
              <div className="space-y-4 pt-2">
                <FormInput
                  label="Mailing address (optional)"
                  type="textarea"
                  {...commonInputProps('mailing_address')}
                  placeholder="Add mailing address"
                />

                <FormInput
                  label="Private comments (optional)"
                  type="textarea"
                  maxLength={1000}
                  {...commonInputProps('private_comments')}
                  placeholder="Add some noteworthy info."
                  helperText={`${formData.private_comments.length}/1000`}
                />
              </div>
            )}
          </div>
        )}

        <div className="mt-8 flex justify-end space-x-3 pt-4 border-t border-gray-200">
          <FormButton
            type="submit"
            variant="primary"
            isLoading={loadingSubmit}
            disabled={loadingSubmit || loadingClients || (!isNewClient && !selectedClientId)}
          >
            {loadingSubmit ? 'Adding...' : 'ADD TO PROJECT'}
          </FormButton>
        </div>
      </form>
    </Modal>
  );
};

export default ParticipantFormModal; 