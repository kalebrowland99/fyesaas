import React, { useState, useEffect, ChangeEvent, Fragment, useRef } from 'react';
import { Organization, OrganizationFormData as CoreOrganizationFormData } from '../../types/organization'; // Renamed to avoid conflict
import { createOrganization, createOrganizationWithClient, updateOrganization } from '../../lib/organizationService';
import { getClients } from '../../lib/clientService';
import { Client } from '../../types/client';
import NonNavigatingClientFormModal from '../NonNavigatingClientFormModal';
// Spinner import removed, FormButton handles its own spinner
import Modal from '../common/Modal';
import FormInput from '../common/FormInput';
import FormButton from '../common/FormButton';
import useFormValidation, { ValidationRules, ValidationRule } from '../common/useFormValidation';

interface OrganizationFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  organization?: Organization;
}

// Interface for the form state managed by the hook
interface OrganizationFormState {
  organizationName: string;
  industry: string;
  phoneNumber: string;
  website: string;
  mailingAddress: string;
  privateComments: string;
}

const initialFormState: OrganizationFormState = {
  organizationName: '',
  industry: '',
  phoneNumber: '',
  website: '',
  mailingAddress: '',
  privateComments: '',
};

const OrganizationFormModal: React.FC<OrganizationFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  organization
}) => {
  const {
    formData,
    errors,
    touched,
    rules,
    handleChange,
    setFieldValue,
    validateForm,
    resetForm,
    markAsTouched
  } = useFormValidation<OrganizationFormState>(initialFormState);

  const [showMoreDetails, setShowMoreDetails] = useState(false);

  // Client data state
  const [selectedClientId, setSelectedClientId] = useState<string>('');

  // State for existing clients
  const [clients, setClients] = useState<Client[]>([]);
  const [loadingClients, setLoadingClients] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);

  // Combobox state for clients
  const [clientSearchInput, setClientSearchInput] = useState('');
  const [filteredClients, setFilteredClients] = useState<Client[]>([]);
  const [showClientDropdown, setShowClientDropdown] = useState(false);
  const clientInputRef = useRef<HTMLDivElement>(null);

  // Modal state
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);

  // Loading state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null); // Renamed error to submitError

  const isEditMode = !!organization;

  const validationRules: ValidationRules = {
    organizationName: [rules.required('Organization name is required')],
    phoneNumber: [
      rules.custom((value: string) => {
        if (!value) return true; // Optional
        return rules.phone().test(value);
      }, 'Please enter a valid phone number')
    ],
    website: [
      rules.custom((value: string) => {
        if (!value) return true; // Optional
        return rules.url().test(value);
      }, 'Please enter a valid URL (e.g., https://example.com)')
    ]
  };

  useEffect(() => {
    if (isOpen) {
      if (organization) {
        resetForm({
          organizationName: organization.name || '',
          industry: organization.industry || '',
          phoneNumber: organization.phone_number || '',
          website: organization.website || '',
          mailingAddress: organization.mailing_address || '',
          privateComments: organization.private_comments || '',
        });
        setShowMoreDetails(
          !!organization.phone_number ||
          !!organization.website ||
          !!organization.mailing_address ||
          !!organization.private_comments
        );
        setSelectedClientId('');
        setClientSearchInput('');
      } else {
        resetForm(initialFormState);
        setShowMoreDetails(false);
        setSelectedClientId('');
        setClientSearchInput('');
      }
      setSubmitError(null);
      fetchClients();
    } else { // When modal closes
      setShowClientDropdown(false);
      setFilteredClients([]);
    }
  }, [isOpen, organization, resetForm]);

  // Click outside handler for client combobox
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (clientInputRef.current && !clientInputRef.current.contains(event.target as Node)) {
        setShowClientDropdown(false);
      }
    };
    if (showClientDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showClientDropdown]);

  const fetchClients = async () => {
    setLoadingClients(true);
    setClientError(null);
    try {
      const { data, error: fetchError } = await getClients();
      if (fetchError) throw new Error(fetchError.message);
      const activeClients = data || [];
      setClients(activeClients);
      // If there's a selected client, try to set the search input
      if (selectedClientId) {
        const currentClient = activeClients.find(c => c.id === selectedClientId);
        if (currentClient) {
          setClientSearchInput(`${currentClient.full_name} (${currentClient.email})`);
        }
      }
    } catch (err) {
      console.error('Error loading clients:', err);
      setClientError(err instanceof Error ? err.message : 'Failed to load clients');
    } finally {
      setLoadingClients(false);
    }
  };

  const handleClientCreated = (newClientId: string, newClientName?: string, newClientEmail?: string) => {
    setIsClientModalOpen(false);
    setSelectedClientId(newClientId);
    if (newClientName && newClientEmail) {
      setClientSearchInput(`${newClientName} (${newClientEmail})`);
    } else {
      // If name/email not passed, fetch clients to get the new client details for display
      fetchClients();
    }
    setShowClientDropdown(false);
    setFilteredClients([]);
  };

  const handleClientSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchTerm = e.target.value;
    setClientSearchInput(searchTerm);
    setSelectedClientId('');

    if (searchTerm) {
      const filtered = clients.filter(client =>
        client.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredClients(filtered);
      setShowClientDropdown(true);
      const exactMatch = clients.find(client =>
        (`${client.full_name} (${client.email})`.toLowerCase() === searchTerm.toLowerCase()) ||
        (client.full_name.toLowerCase() === searchTerm.toLowerCase()) ||
        (client.email.toLowerCase() === searchTerm.toLowerCase())
      );
      if (exactMatch) {
        setSelectedClientId(exactMatch.id);
      } else {
        setSelectedClientId(''); // Explicitly clear if no exact match, allowing "Add new" to be distinct
      }
    } else {
      setFilteredClients([]);
      setShowClientDropdown(false);
      setSelectedClientId('');
    }
  };

  const handleInitiateNewClientCreationFromSearch = (searchQuery: string) => {
    // Logic to potentially pre-fill NonNavigatingClientFormModal can be added later if needed
    // For now, just open the modal for a new client.
    setIsClientModalOpen(true);
    setShowClientDropdown(false);
    // Optionally, you could try to parse 'searchQuery' for a name to pass to NonNavigatingClientFormModal
  };

  const handleSelectExistingClient = (client: Client) => {
    setClientSearchInput(`${client.full_name} (${client.email})`);
    setSelectedClientId(client.id);
    setShowClientDropdown(false);
    setFilteredClients([]);
  };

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
      const orgSubmitData: CoreOrganizationFormData = {
        name: formData.organizationName,
        industry: formData.industry || undefined,
        phone_number: formData.phoneNumber || undefined,
        website: formData.website || undefined,
        mailing_address: formData.mailingAddress || undefined,
        private_comments: formData.privateComments || undefined
      };

      if (isEditMode && organization) {
        const { error: updateError } = await updateOrganization(organization.id, orgSubmitData);
        if (updateError) throw new Error(updateError.message);
      } else if (selectedClientId) { // Link to existing or newly created client
        const { error: createWithClientError } = await createOrganizationWithClient(orgSubmitData, selectedClientId);
        if (createWithClientError) throw new Error(createWithClientError.message);
      } else { // Create organization without client link
        const { error: createError } = await createOrganization(orgSubmitData);
        if (createError) throw new Error(createError.message);
      }

      onSuccess();
      onClose();
    } catch (err) {
      console.error('Error processing organization:', err);
      setSubmitError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const commonInputProps = (fieldName: keyof OrganizationFormState, customOnChange?: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void) => ({
    name: fieldName,
    value: formData[fieldName],
    onChange: customOnChange || handleChange,
    onBlur: () => markAsTouched(fieldName),
    error: errors[fieldName],
    touched: touched[fieldName],
    requirements: (validationRules[fieldName] as ValidationRule[])?.map(r => r.message).filter(Boolean) || [],
  });

  const footerContent = (
    <div className="flex justify-end space-x-3">
      <FormButton variant="secondary" onClick={onClose} disabled={isSubmitting} type="button">
        Cancel
      </FormButton>
      <FormButton
        type="button"
        onClick={handleSubmit}
        isLoading={isSubmitting}
        disabled={isSubmitting || isClientModalOpen}
        variant="primary"
      >
        {isSubmitting ? 'Saving...' : (isEditMode ? 'Save changes' : 'Create organization')}
      </FormButton>
    </div>
  );

  const shouldShowCreateNewClientOption = clientSearchInput &&
    !clients.some(client =>
      (`${client.full_name} (${client.email})`.toLowerCase() === clientSearchInput.toLowerCase()) ||
      (client.full_name.toLowerCase() === clientSearchInput.toLowerCase()) ||
      (client.email.toLowerCase() === clientSearchInput.toLowerCase())
    ) &&
    !filteredClients.some(client =>
      (`${client.full_name} (${client.email})`.toLowerCase() === clientSearchInput.toLowerCase()) ||
      (client.full_name.toLowerCase() === clientSearchInput.toLowerCase()) ||
      (client.email.toLowerCase() === clientSearchInput.toLowerCase())
    );

  if (!isOpen) return null;

  return (
    <Fragment>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={isEditMode ? 'Edit organization' : 'Add organization'}
        footer={footerContent}
        maxWidth="xl" // Matching original max-w-md
      >
        <form onSubmit={handleSubmit}>
          {submitError && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">
              {submitError}
            </div>
          )}

          <div className="space-y-4">
            <div className="uppercase text-xs font-medium text-gray-500 mb-2">ORGANIZATION</div>

            <FormInput
              label="Name"
              {...commonInputProps('organizationName')}
              placeholder="Ex. Honeybook"
              required
            />

            <FormInput
              label="Industry"
              {...commonInputProps('industry')}
              placeholder="Ex. marketing"
            />

            <div>
              <button
                type="button"
                onClick={() => setShowMoreDetails(!showMoreDetails)}
                className="flex items-center text-black hover:text-gray-800 text-sm focus:outline-none py-1"
              >
                <svg
                  className={`w-4 h-4 mr-1 transition-transform transform ${showMoreDetails ? 'rotate-90' : ''}`}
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

            {showMoreDetails && (
              <div className="space-y-4 bg-gray-50 p-4 rounded-md">
                <div className="grid grid-cols-2 gap-4">
                  <FormInput
                    label="Phone number"
                    type="tel"
                    {...commonInputProps('phoneNumber')}
                    placeholder="Ex. (123) 456-7890"
                  />
                  <FormInput
                    label="Website"
                    type="text" // Using text, validation rule will check for URL pattern
                    {...commonInputProps('website')}
                    placeholder="Add website URL"
                  />
                </div>

                <FormInput
                  label="Mailing address"
                  type="text"
                  {...commonInputProps('mailingAddress')}
                  placeholder="Add address: Street, City, Zip"
                />

                <FormInput
                  label="Private comments"
                  type="textarea"
                  {...commonInputProps('privateComments')}
                  placeholder="Add private comments"
                />
              </div>
            )}

            {!isEditMode && (
              <>
                <div className="pt-4 border-t">
                  <div className="uppercase text-xs font-medium text-gray-500 mb-2">CLIENT</div>

                  <div className="space-y-4">
                    <div>
                      <div className="relative" ref={clientInputRef}>
                        <input
                          type="text"
                          id="client-search-input"
                          name="clientSearchInput"
                          value={clientSearchInput}
                          onChange={handleClientSearchInputChange}
                          onFocus={() => {
                            if (!clients.length) fetchClients();
                            setShowClientDropdown(true);
                          }}
                          placeholder="Search or select a client"
                          className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                          disabled={loadingClients}
                        />

                        {showClientDropdown && (clientSearchInput || filteredClients.length > 0 || loadingClients) && (
                          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                            {loadingClients && <div className="px-3 py-2 text-sm text-gray-500">Loading clients...</div>}
                            {!loadingClients && filteredClients.map(client => (
                              <div
                                key={client.id}
                                onClick={() => handleSelectExistingClient(client)}
                                className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                              >
                                {client.full_name} ({client.email})
                              </div>
                            ))}
                            {!loadingClients && shouldShowCreateNewClientOption && clientSearchInput && (
                              <div
                                onClick={() => handleInitiateNewClientCreationFromSearch(clientSearchInput)}
                                className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm text-blue-600"
                              >
                                + Add "{clientSearchInput}" as new client
                              </div>
                            )}
                            {!loadingClients && !filteredClients.length && !shouldShowCreateNewClientOption && clientSearchInput && (
                              <div className="px-3 py-2 text-sm text-gray-500">No clients found matching "{clientSearchInput}".</div>
                            )}
                          </div>
                        )}

                        {clientError && !loadingClients && (
                          <p className="mt-1 text-sm text-red-600">{clientError}</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </form>
      </Modal>

      <NonNavigatingClientFormModal
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
        onSuccess={(id, name, email) => handleClientCreated(id, name, email)}
      // Consider passing clientSearchInput here if you want to pre-fill the name in NonNavigatingClientFormModal
      // initialName={clientSearchInput ? clientSearchInput : undefined} // Example pre-fill, ensure createNewClient is removed if used
      />
    </Fragment>
  );
};

export default OrganizationFormModal; 