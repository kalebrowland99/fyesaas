import React, { useState, useEffect } from 'react';
import { Client, ClientFormData as CoreClientFormData } from '../types/client';
import { createClient, updateClient } from '../lib/clientService';
import Modal from './common/Modal';
import FormInput from './common/FormInput';
import FormButton from './common/FormButton';
import useFormValidation, { ValidationRules, ValidationRule } from './common/useFormValidation';

interface NonNavigatingClientFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  client?: Client;
  onSuccess: (clientId: string, clientName?: string, clientEmail?: string) => void;
  initialName?: string;
}

interface NonNavigatingClientFormState {
  full_name: string;
  email: string;
  phone_number: string;
  website: string;
  organization: string;
  job_title: string;
  mailing_address: string;
  private_comments: string;
}

const initialFormState: NonNavigatingClientFormState = {
  full_name: '',
  email: '',
  phone_number: '',
  website: '',
  organization: '',
  job_title: '',
  mailing_address: '',
  private_comments: '',
};

const NonNavigatingClientFormModal: React.FC<NonNavigatingClientFormModalProps> = ({
  isOpen,
  onClose,
  client,
  onSuccess,
  initialName,
}) => {
  const {
    formData,
    errors,
    touched,
    rules,
    handleChange,
    validateForm,
    resetForm,
    markAsTouched
  } = useFormValidation<NonNavigatingClientFormState>(initialFormState);

  const [showExtendedFields, setShowExtendedFields] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditMode = !!client;

  const validationRules: ValidationRules = {
    full_name: [rules.required('Full name is required')],
    email: [
      rules.required('Email is required'),
      rules.email('Please enter a valid email address'),
    ],
    phone_number: [
      rules.custom((value: string) => {
        if (!value) return true;
        return rules.phone().test(value);
      }, 'Please enter a valid phone number')
    ],
    website: [
      rules.custom((value: string) => {
        if (!value) return true;
        return rules.url().test(value);
      }, 'Please enter a valid URL (e.g., https://example.com)')
    ],
  };

  useEffect(() => {
    if (isOpen) {
      if (client) {
        resetForm({
          full_name: client.full_name,
          email: client.email,
          phone_number: client.phone_number || '',
          website: client.website || '',
          organization: client.organization || '',
          job_title: client.job_title || '',
          mailing_address: client.mailing_address || '',
          private_comments: client.private_comments || '',
        });
        if (client.mailing_address || client.private_comments) {
          setShowExtendedFields(true);
        } else {
          setShowExtendedFields(false);
        }
      } else {
        resetForm({
          ...initialFormState,
          full_name: initialName || '',
        });
        setShowExtendedFields(false);
      }
      setSubmitError(null);
    }
  }, [isOpen, client, resetForm, initialName]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSubmitError(null);

    const isFormValid = validateForm(validationRules);
    if (!isFormValid) {
      setSubmitError("Please correct the errors in the form.");
      return;
    }

    setIsSubmitting(true);

    try {
      const clientSubmitData: CoreClientFormData = { ...formData };

      if (isEditMode && client) {
        const { error: updateError } = await updateClient(client.id, clientSubmitData);
        if (updateError) throw new Error(updateError.message);
        onSuccess(client.id, formData.full_name, formData.email);
      } else {
        const { data, error: createError } = await createClient(clientSubmitData);
        if (createError) throw new Error(createError.message);

        let clientId = null;
        if (Array.isArray(data) && data.length > 0 && data[0].id) {
          clientId = data[0].id;
        } else if (data && (data as any).id) {
          clientId = (data as any).id;
        }

        if (!clientId) {
          throw new Error('Failed to retrieve ID of created client');
        }
        onSuccess(clientId, formData.full_name, formData.email);
      }
    } catch (err: any) {
      setSubmitError(err.message || 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const commonInputProps = (fieldName: keyof NonNavigatingClientFormState) => ({
    name: fieldName,
    value: formData[fieldName],
    onChange: handleChange,
    onBlur: () => markAsTouched(fieldName),
    error: errors[fieldName],
    touched: touched[fieldName],
    requirements: (validationRules[fieldName] as ValidationRule[])?.map(r => r.message).filter(Boolean) || [],
  });

  const footerContent = (
    <div className="flex justify-end space-x-3">
      <FormButton
        type="button"
        onClick={handleSubmit}
        isLoading={isSubmitting}
        disabled={isSubmitting}
        variant="primary"
      >
        {isSubmitting ? 'Saving...' : (isEditMode ? 'Save Changes' : 'Create Client')}
      </FormButton>
    </div>
  );

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditMode ? 'Edit Client' : 'Add New Client'}
      footer={footerContent}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit}>
        {submitError && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">
            {submitError}
          </div>
        )}

        <div className="space-y-4">
          <FormInput
            label="Full Name"
            {...commonInputProps('full_name')}
            required
            placeholder="Ex. Jane Doe"
          />
          <FormInput
            label="Email"
            type="email"
            {...commonInputProps('email')}
            required
            placeholder="Ex. jane.doe@example.com"
          />
          <FormInput
            label="Phone Number"
            type="tel"
            {...commonInputProps('phone_number')}
            placeholder="Ex. (123) 456-7890"
          />
          <FormInput
            label="Website"
            type="text"
            {...commonInputProps('website')}
            placeholder="Ex. https://example.com"
          />
          <FormInput
            label="Organization"
            {...commonInputProps('organization')}
            placeholder="Ex. Acme Corp"
          />
          <FormInput
            label="Job Title"
            {...commonInputProps('job_title')}
            placeholder="Ex. Project Manager"
          />

          <div>
            <button
              type="button"
              onClick={() => setShowExtendedFields(!showExtendedFields)}
              className="flex items-center text-black hover:text-gray-800 text-sm focus:outline-none py-1"
            >
              <svg
                className={`w-4 h-4 mr-1 transition-transform transform ${showExtendedFields ? 'rotate-90' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
              </svg>
              More details
            </button>
          </div>

          {showExtendedFields && (
            <div className="space-y-4 bg-gray-50 p-4 rounded-md">
              <FormInput
                label="Mailing Address"
                type="textarea"
                {...commonInputProps('mailing_address')}
                placeholder="Ex. 123 Main St, Anytown, USA"
              />
              <FormInput
                label="Private Comments"
                type="textarea"
                {...commonInputProps('private_comments')}
                placeholder="Notes visible only to you"
              />
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default NonNavigatingClientFormModal; 