import React, { useState, useEffect, useRef } from 'react';
import { Client, ClientFormData } from '../types/client';
import { createClient, updateClient } from '../lib/clientService';
import { getOrganizations, addClientToOrganization, createOrganization } from '../lib/organizationService';
import { Organization } from '../types/organization';
import NonNavigatingOrganizationFormModal from './NonNavigatingOrganizationFormModal';
import Spinner from './common/Spinner';
import Modal from './common/Modal';
import FormInput from './common/FormInput';
import FormButton from './common/FormButton';
import useFormValidation, { ValidationRules } from './common/useFormValidation';

interface ClientFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  client?: Client;
  onSuccess: () => void;
}

const initialFormState: ClientFormData = {
  full_name: '',
  email: '',
  phone_number: '',
  website: '',
  organization: '',
  job_title: '',
  mailing_address: '',
  private_comments: ''
};

const ClientFormModal: React.FC<ClientFormModalProps> = ({
  isOpen,
  onClose,
  client,
  onSuccess
}) => {
  // Use the validation hook
  const {
    formData,
    errors,
    touched,
    rules,
    handleChange,
    setFieldValue,
    validateForm,
    resetForm
  } = useFormValidation<ClientFormData>(initialFormState);

  const [showExtendedFields, setShowExtendedFields] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Organization-related state
  const [createNewOrg, setCreateNewOrg] = useState(false);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loadingOrganizations, setLoadingOrganizations] = useState(false);
  const [orgError, setOrgError] = useState<string | null>(null);
  const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [newlyCreatedOrgId, setNewlyCreatedOrgId] = useState<string | null>(null);

  // New state for combobox-style organization input
  const [organizationSearchInput, setOrganizationSearchInput] = useState('');
  const [filteredOrganizations, setFilteredOrganizations] = useState<Organization[]>([]);
  const [showOrganizationDropdown, setShowOrganizationDropdown] = useState(false);
  const [organizationDetailsAdded, setOrganizationDetailsAdded] = useState(false);

  const orgInputRef = useRef<HTMLDivElement>(null); // Ref for click outside detection

  // Define validation rules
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
      rules.phone('Please enter a valid phone number (optional)')
    ],
    website: [
      rules.url('Please enter a valid URL (optional)')
    ]
  };

  // Reset form when modal opens/closes or client changes
  useEffect(() => {
    if (isOpen) {
      if (client) {
        // If client exists, we're in edit mode
        resetForm({
          full_name: client.full_name,
          email: client.email,
          phone_number: client.phone_number || '',
          website: client.website || '',
          organization: client.organization || '',
          job_title: client.job_title || '',
          mailing_address: client.mailing_address || '',
          private_comments: client.private_comments || ''
        });

        setOrganizationSearchInput(client.organization || '');
        // If any extended fields have data, expand that section
        if (client.mailing_address || client.private_comments) {
          setShowExtendedFields(true);
        }

        // Default to using existing organization if one is set
        const existingOrgMatch = organizations.find(o => o.name.toLowerCase() === (client.organization || '').toLowerCase());
        if (existingOrgMatch) {
          setSelectedOrgId(existingOrgMatch.id);
          setFieldValue('organization', existingOrgMatch.name);
          setOrganizationSearchInput(existingOrgMatch.name);
          setCreateNewOrg(false);
          setOrganizationDetailsAdded(true);
        } else if (client.organization) {
          setCreateNewOrg(true);
          setSelectedOrgId('');
          setOrganizationDetailsAdded(false);
        } else {
          setCreateNewOrg(false);
          setSelectedOrgId('');
          setOrganizationDetailsAdded(false);
        }
      } else {
        // Reset form for new client
        resetForm(initialFormState);
        setOrganizationSearchInput('');
        setShowExtendedFields(false);
        setCreateNewOrg(false);
        setSelectedOrgId('');
        setNewlyCreatedOrgId(null);
        setOrganizationDetailsAdded(false);
      }
      setSubmitError(null);

      // Fetch organizations when modal opens
      fetchOrganizations();
    } else {
      setShowOrganizationDropdown(false);
      setFilteredOrganizations([]);
      setOrganizationDetailsAdded(false);
    }
  }, [isOpen, client, resetForm, setFieldValue]);

  // Click outside listener for organization dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (orgInputRef.current && !orgInputRef.current.contains(event.target as Node)) {
        setShowOrganizationDropdown(false);
      }
    };
    if (showOrganizationDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showOrganizationDropdown]);

  // When organizations are loaded, and if editing a client with an org name,
  // try to match the name to an existing org to potentially set selectedOrgId.
  useEffect(() => {
    if (isOpen && client && client.organization && !selectedOrgId && organizations.length > 0) {
      const preExistingOrg = organizations.find(o => o.name.toLowerCase() === client.organization?.toLowerCase());
      if (preExistingOrg) {
        setSelectedOrgId(preExistingOrg.id);
        setFieldValue('organization', preExistingOrg.name);
        setOrganizationSearchInput(preExistingOrg.name);
        setCreateNewOrg(false);
        setOrganizationDetailsAdded(true);
      } else {
        setCreateNewOrg(true);
        setSelectedOrgId('');
        setOrganizationDetailsAdded(false);
      }
    }
  }, [isOpen, client, organizations, selectedOrgId, setFieldValue]);

  const fetchOrganizations = async () => {
    setLoadingOrganizations(true);
    setOrgError(null);

    try {
      const { data, error } = await getOrganizations();

      if (error) {
        throw new Error(error.message);
      }

      setOrganizations(data || []);
    } catch (err) {
      console.error('Error loading organizations:', err);
      setOrgError(err instanceof Error ? err.message : 'Failed to load organizations');
    } finally {
      setLoadingOrganizations(false);
    }
  };

  const handleOrgCreated = (orgName: string, organizationId: string) => {
    // Close the organization modal
    setIsOrgModalOpen(false);

    // Update the organization name in the form data
    setFieldValue('organization', orgName);
    setOrganizationSearchInput(orgName);

    // Save the organization ID to use when submitting the form
    setNewlyCreatedOrgId(organizationId);
    setCreateNewOrg(true);
    setSelectedOrgId('');
    setOrganizationDetailsAdded(true);

    // Fetch the updated list of organizations
    fetchOrganizations();
  };

  const handleOrganizationSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchTerm = e.target.value;
    setOrganizationSearchInput(searchTerm);
    setFieldValue('organization', searchTerm);
    setOrganizationDetailsAdded(false);
    setNewlyCreatedOrgId(null);

    if (searchTerm) {
      const filtered = organizations.filter(org =>
        org.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredOrganizations(filtered);
      setShowOrganizationDropdown(true);
      const exactMatch = organizations.find(org => org.name.toLowerCase() === searchTerm.toLowerCase());
      if (exactMatch) {
        setSelectedOrgId(exactMatch.id);
        setCreateNewOrg(false);
        setOrganizationDetailsAdded(true);
      } else {
        setSelectedOrgId('');
        setCreateNewOrg(true);
      }
    } else {
      setFilteredOrganizations([]);
      setShowOrganizationDropdown(false);
      setSelectedOrgId('');
      setCreateNewOrg(false);
      setOrganizationDetailsAdded(false);
    }
  };

  const handleSelectExistingOrg = (org: Organization) => {
    setOrganizationSearchInput(org.name);
    setFieldValue('organization', org.name);
    setSelectedOrgId(org.id);
    setCreateNewOrg(false);
    setShowOrganizationDropdown(false);
    setFilteredOrganizations([]);
    setOrganizationDetailsAdded(true);
    setNewlyCreatedOrgId(null);
  };

  const handleInitiateNewOrgCreation = (orgName: string) => {
    setOrganizationSearchInput(orgName);
    setFieldValue('organization', orgName);
    setSelectedOrgId('');
    setCreateNewOrg(true);
    setShowOrganizationDropdown(false);
    setFilteredOrganizations([]);
    setOrganizationDetailsAdded(false);
    setNewlyCreatedOrgId(null);
  };

  const handleOpenOrgDetailsModal = () => {
    if (formData.organization?.trim()) {
      setIsOrgModalOpen(true);
    } else {
      console.warn("Organization name is empty, cannot open details modal.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate the form before submission
    const isValid = validateForm(validationRules);
    if (!isValid) {
      return;
    }

    setLoading(true);
    setSubmitError(null);

    try {
      // Create/update the client
      let clientResponse;
      let clientId: string | null = null;
      let orgId: string | null = null;

      // If creating a new organization
      if (createNewOrg) {
        if (newlyCreatedOrgId) {
          // Use the organization ID created via the modal
          orgId = newlyCreatedOrgId;
        } else if (formData.organization?.trim()) {
          // Create a new organization if we don't have an ID yet
          const { data: newOrgData, error: newOrgError } = await createOrganization({
            name: formData.organization.trim(),
          });

          if (newOrgError) {
            console.error('Error creating organization:', newOrgError);
            throw new Error(newOrgError.message);
          }

          if (newOrgData && newOrgData.length > 0) {
            orgId = newOrgData[0].id;
          }
        }
      }

      if (client) {
        // Update existing client
        clientResponse = await updateClient(client.id, formData);
        if (clientResponse.error) throw new Error(clientResponse.error.message);
        clientId = client.id;

        // If we've created a new organization, link it to the existing client
        if (orgId && clientId) {
          const { error: linkError } = await addClientToOrganization(orgId, clientId);
          if (linkError) {
            console.error('Error linking client to organization:', linkError);
          }
        }
      } else {
        // For new client, use the organization name from the selected org or the input field
        let clientData = { ...formData };

        if (!createNewOrg && selectedOrgId) {
          const selectedOrg = organizations.find(org => org.id === selectedOrgId);
          if (selectedOrg) {
            clientData.organization = selectedOrg.name;
          }
        }

        // Create new client
        clientResponse = await createClient(clientData);
        if (clientResponse.error) throw new Error(clientResponse.error.message);

        // Extract the client ID
        if (Array.isArray(clientResponse.data) && clientResponse.data.length > 0) {
          clientId = clientResponse.data[0].id;
        } else if (clientResponse.data && clientResponse.data.id) {
          clientId = clientResponse.data.id;
        }
      }

      // Now handle organization linking if a new client was created
      if (clientId) {
        if (!createNewOrg && selectedOrgId) {
          // Link to existing organization
          const { error: linkError } = await addClientToOrganization(selectedOrgId, clientId);
          if (linkError) {
            console.error('Error linking client to organization:', linkError);
            // We don't throw here as the client was still created
          }
        } else if (createNewOrg && orgId) {
          // Link to newly created organization
          const { error: linkError } = await addClientToOrganization(orgId, clientId);
          if (linkError) {
            console.error('Error linking client to new organization:', linkError);
            // We don't throw here as the client was still created
          }
        }
      }

      // Successfully processed client
      onSuccess();
      onClose();

      // Navigate to the client detail page for new clients
      if (clientId && !client) {
        window.location.href = `/clients/${clientId}`;
      }
    } catch (err: any) {
      setSubmitError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  // Determine if the "Add [org name]" option should be shown in the dropdown
  const shouldShowCreateNewOrgOption = organizationSearchInput &&
    !organizations.some(org => org.name.toLowerCase() === organizationSearchInput.toLowerCase()) &&
    !filteredOrganizations.some(org => org.name.toLowerCase() === organizationSearchInput.toLowerCase());

  const showMoreDetailsButton = createNewOrg && formData.organization?.trim() && !organizationDetailsAdded;

  // Modal footer buttons
  const footerContent = (
    <div className="flex justify-end space-x-3">
      <FormButton
        variant="primary"
        onClick={handleSubmit}
        isLoading={loading}
        type="submit"
      >
        {client ? 'Update' : 'Save'}
      </FormButton>
    </div>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={client ? 'Edit Contact' : 'Add New Contact'}
        footer={footerContent}
        maxWidth="xl"
      >
        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            {submitError && (
              <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-md">
                {submitError}
              </div>
            )}

            {/* Required fields */}
            <FormInput
              label="Full Name"
              name="full_name"
              value={formData.full_name}
              onChange={handleChange}
              required
              error={errors.full_name}
              touched={touched.full_name}
              requirements={['Full name is required', 'Maximum 100 characters']}
            />

            <FormInput
              label="Email"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              required
              error={errors.email}
              touched={touched.email}
              requirements={['Valid email address is required']}
            />

            {/* Optional fields */}
            <FormInput
              label="Phone Number"
              name="phone_number"
              type="tel"
              value={formData.phone_number}
              onChange={handleChange}
              error={errors.phone_number}
              touched={touched.phone_number}
              helperText="Optional: Format (123) 456-7890"
            />

            <FormInput
              label="Website"
              name="website"
              type="text"
              value={formData.website}
              onChange={handleChange}
              error={errors.website}
              touched={touched.website}
              placeholder="https://example.com"
              helperText="Optional: Include https:// for valid URLs"
            />

            {/* Organization Combobox-style Input */}
            <div className="space-y-2">
              <div className="relative" ref={orgInputRef}>
                <label htmlFor="organization-search" className="block text-sm font-medium text-gray-700 mb-1">Organization</label>
                <input
                  type="text"
                  name="organization-search"
                  id="organization-search"
                  placeholder="Search or add organization"
                  value={organizationSearchInput}
                  onChange={handleOrganizationSearchInputChange}
                  onFocus={() => setShowOrganizationDropdown(true)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
                {showOrganizationDropdown && (organizationSearchInput || filteredOrganizations.length > 0) && (
                  <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {filteredOrganizations.map(org => (
                      <div
                        key={org.id}
                        onClick={() => handleSelectExistingOrg(org)}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                      >
                        {org.name}
                      </div>
                    ))}
                    {shouldShowCreateNewOrgOption && organizationSearchInput && (
                      <div
                        onClick={() => handleInitiateNewOrgCreation(organizationSearchInput)}
                        className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm text-black"
                      >
                        + Add "{organizationSearchInput}"
                      </div>
                    )}
                    {loadingOrganizations && (
                      <div className="px-3 py-2 text-sm text-gray-500">Loading organizations...</div>
                    )}
                  </div>
                )}
              </div>

              {showMoreDetailsButton && (
                <button
                  type="button"
                  onClick={handleOpenOrgDetailsModal}
                  className="mt-2 text-sm text-black hover:text-gray-800 focus:outline-none flex items-center"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                  Add more details for "{formData.organization}"
                </button>
              )}
              {organizationDetailsAdded && createNewOrg && newlyCreatedOrgId && (
                <div className="mt-2 text-sm text-green-600 flex items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Organization details added.
                </div>
              )}
            </div>

            <FormInput
              label="Job Title"
              name="job_title"
              value={formData.job_title}
              onChange={handleChange}
              helperText="Optional: Position at the organization"
            />

            {/* More details button */}
            <div>
              <button
                type="button"
                onClick={() => setShowExtendedFields(!showExtendedFields)}
                className="flex items-center text-black hover:text-gray-800"
              >
                <svg
                  className={`w-4 h-4 mr-1 transform transition-transform ${showExtendedFields ? 'rotate-90' : ''}`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
                More details
              </button>
            </div>

            {/* Extended fields */}
            {showExtendedFields && (
              <div className="space-y-4 pt-2 border-t border-gray-200 mt-2">
                <FormInput
                  label="Mailing Address"
                  name="mailing_address"
                  type="textarea"
                  value={formData.mailing_address}
                  onChange={handleChange}
                  helperText="Optional: Full postal address"
                />

                <FormInput
                  label="Private Comments"
                  name="private_comments"
                  type="textarea"
                  value={formData.private_comments}
                  onChange={handleChange}
                  helperText="Optional: Notes visible only to you"
                  maxLength={500}
                />
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Organization Modal for additional details */}
      {isOrgModalOpen && (
        <NonNavigatingOrganizationFormModal
          isOpen={isOrgModalOpen}
          onClose={() => setIsOrgModalOpen(false)}
          onSuccess={handleOrgCreated}
          initialName={formData.organization}
        />
      )}
    </>
  );
};

export default ClientFormModal; 