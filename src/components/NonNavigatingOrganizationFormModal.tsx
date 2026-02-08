import React, { useState, useEffect, ChangeEvent } from 'react';
import { OrganizationFormData as CoreOrganizationFormData } from '../types/organization';
import { createOrganization } from '../lib/organizationService';
import Modal from './common/Modal';
import FormInput from './common/FormInput';
import FormButton from './common/FormButton';
import useFormValidation, { ValidationRules, ValidationRule } from './common/useFormValidation';

interface NonNavigatingOrganizationFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (organizationName: string, organizationId: string) => void;
  initialName?: string;
}

interface NonNavigatingOrganizationFormState {
  organizationName: string;
  industry: string;
  phoneNumber: string;
  website: string;
  mailingAddress: string;
  privateComments: string;
}

const initialFormState: NonNavigatingOrganizationFormState = {
  organizationName: '',
  industry: '',
  phoneNumber: '',
  website: '',
  mailingAddress: '',
  privateComments: '',
};

const NonNavigatingOrganizationFormModal: React.FC<NonNavigatingOrganizationFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialName = ''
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
  } = useFormValidation<NonNavigatingOrganizationFormState>(initialFormState);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const validationRules: ValidationRules = {
    organizationName: [rules.required('Organization name is required')],
    phoneNumber: [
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
    ]
  };

  useEffect(() => {
    if (isOpen) {
      resetForm({
        ...initialFormState,
        organizationName: initialName,
      });
      setSubmitError(null);
    }
  }, [isOpen, initialName, resetForm]);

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
      const organizationData: CoreOrganizationFormData = {
        name: formData.organizationName,
        industry: formData.industry || undefined,
        phone_number: formData.phoneNumber || undefined,
        website: formData.website || undefined,
        mailing_address: formData.mailingAddress || undefined,
        private_comments: formData.privateComments || undefined
      };

      const { data, error: createError } = await createOrganization(organizationData);

      if (createError) throw new Error(createError.message);

      if (data && data.length > 0 && data[0].id) {
        onSuccess(formData.organizationName, data[0].id);
      } else {
        throw new Error('Organization was created but no ID was returned');
      }
    } catch (err) {
      console.error('Error creating organization:', err);
      setSubmitError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const commonInputProps = (fieldName: keyof NonNavigatingOrganizationFormState) => ({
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
        {isSubmitting ? 'Creating...' : 'Create'}
      </FormButton>
    </div>
  );

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add organization"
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
            label="Name"
            {...commonInputProps('organizationName')}
            required
            placeholder="Ex. Honeybook"
          />
          <FormInput
            label="Industry"
            {...commonInputProps('industry')}
            placeholder="Ex. marketing"
          />
          <FormInput
            label="Phone Number"
            type="tel"
            {...commonInputProps('phoneNumber')}
            placeholder="Ex. (555) 123-4567"
          />
          <FormInput
            label="Website"
            type="text"
            {...commonInputProps('website')}
            placeholder="Ex. https://example.com"
          />
          <FormInput
            label="Mailing Address"
            type="textarea"
            {...commonInputProps('mailingAddress')}
            placeholder="Add address: Street, City, Zip"
          />
          <FormInput
            label="Private Comments"
            type="textarea"
            {...commonInputProps('privateComments')}
            placeholder="Add private comments"
          />
        </div>
      </form>
    </Modal>
  );
};

export default NonNavigatingOrganizationFormModal; 