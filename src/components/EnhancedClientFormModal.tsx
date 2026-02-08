import React, { useState, useEffect, useRef, ChangeEvent } from 'react';
import { Client, ClientFormData } from '../types/client';
import { createClient, updateClient } from '../lib/clientService';
import { getProjectsWithClients } from '../lib/projectService';
import { addProjectParticipant } from '../lib/participantService';
import { getOrganizations, addClientToOrganization, createOrganization } from '../lib/organizationService';
import { Project } from '../types/project';
import { Organization } from '../types/organization';
import NonNavigatingProjectFormModal from './NonNavigatingProjectFormModal';
import NonNavigatingOrganizationFormModal from './NonNavigatingOrganizationFormModal';
import Spinner from './common/Spinner';
import Modal from './common/Modal';
import FormInput from './common/FormInput';
import FormButton from './common/FormButton';
import useFormValidation, { ValidationRules } from './common/useFormValidation';

interface EnhancedClientFormModalProps {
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

const EnhancedClientFormModal: React.FC<EnhancedClientFormModalProps> = ({
  isOpen,
  onClose,
  client,
  onSuccess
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
  } = useFormValidation<ClientFormData>(initialFormState);

  const [showExtendedFields, setShowExtendedFields] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [createdClientId, setCreatedClientId] = useState<string | null>(null);
  const [addToProject, setAddToProject] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [addingToProject, setAddingToProject] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [createNewOrg, setCreateNewOrg] = useState(false);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loadingOrganizations, setLoadingOrganizations] = useState(false);
  const [orgError, setOrgError] = useState<string | null>(null);
  const [isOrgModalOpen, setIsOrgModalOpen] = useState(false);
  const [selectedOrgId, setSelectedOrgId] = useState<string>('');
  const [newlyCreatedOrgId, setNewlyCreatedOrgId] = useState<string | null>(null);

  const [organizationSearchInput, setOrganizationSearchInput] = useState('');
  const [filteredOrganizations, setFilteredOrganizations] = useState<Organization[]>([]);
  const [showOrganizationDropdown, setShowOrganizationDropdown] = useState(false);
  const [organizationDetailsAdded, setOrganizationDetailsAdded] = useState(false);

  const [projectSearchInput, setProjectSearchInput] = useState('');
  const [filteredProjects, setFilteredProjects] = useState<Project[]>([]);
  const [showProjectDropdown, setShowProjectDropdown] = useState(false);
  const projectInputRef = useRef<HTMLDivElement>(null);

  const orgInputRef = useRef<HTMLDivElement>(null);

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
      rules.custom((value) => !value || rules.phone().test(value), 'Please enter a valid phone number')
    ],
    job_title: [
      rules.maxLength(100, 'Job title must be less than 100 characters')
    ],
    mailing_address: [
      rules.maxLength(255, 'Mailing address must be less than 255 characters')
    ],
    private_comments: [
      rules.maxLength(1000, 'Private comments must be less than 1000 characters')
    ]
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
          private_comments: client.private_comments || ''
        });
        setOrganizationSearchInput(client.organization || '');
        if (client.mailing_address || client.private_comments) {
          setShowExtendedFields(true);
        }
        const existingOrgMatch = organizations.find(o => o.name.toLowerCase() === (client.organization || '').toLowerCase());
        if (existingOrgMatch) {
          setSelectedOrgId(existingOrgMatch.id);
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
        resetForm(initialFormState);
        setOrganizationSearchInput('');
        setShowExtendedFields(false);
        setAddToProject(false);
        setSelectedProjectId(null);
        setCreatedClientId(null);
        setSuccessMessage(null);
        setSubmitError(null);
        setAddingToProject(false);
        setCreateNewOrg(false);
        setSelectedOrgId('');
        setNewlyCreatedOrgId(null);
        setOrganizationDetailsAdded(false);
        setProjectSearchInput('');
        setFilteredProjects([]);
        setShowProjectDropdown(false);
      }
      fetchOrganizations();
      if (addToProject) {
        fetchProjects();
      }
    } else {
      setShowOrganizationDropdown(false);
      setFilteredOrganizations([]);
      setOrganizationDetailsAdded(false);
    }
  }, [isOpen, client, resetForm]);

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

  useEffect(() => {
    if (addToProject) {
      fetchProjects();
    }
  }, [addToProject]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (projectInputRef.current && !projectInputRef.current.contains(event.target as Node)) {
        setShowProjectDropdown(false);
      }
    };
    if (showProjectDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showProjectDropdown]);

  const fetchOrganizations = async () => {
    setLoadingOrganizations(true);
    setOrgError(null);
    try {
      const { data, error } = await getOrganizations();
      if (error) throw new Error(error.message);
      setOrganizations(data || []);
    } catch (err) {
      console.error('Error loading organizations:', err);
      setOrgError(err instanceof Error ? err.message : 'Failed to load organizations');
    } finally {
      setLoadingOrganizations(false);
    }
  };

  const fetchProjects = async () => {
    setLoadingProjects(true);
    setProjectError(null);
    try {
      const { data, error } = await getProjectsWithClients();
      if (error) throw new Error(error.message);
      setProjects(data || []);
    } catch (err) {
      console.error('Error loading projects:', err);
      setProjectError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setLoadingProjects(false);
    }
  };

  const handleOrgCreated = (organizationName: string, organizationId: string) => {
    setIsOrgModalOpen(false);
    setFieldValue('organization', organizationName);
    setOrganizationSearchInput(organizationName);
    setNewlyCreatedOrgId(organizationId);
    setCreateNewOrg(true);
    setSelectedOrgId('');
    setOrganizationDetailsAdded(true);
    fetchOrganizations();
  };

  const handleProjectCreated = (newlyCreatedProjectId?: string, newlyCreatedProjectName?: string) => {
    setIsProjectModalOpen(false);
    if (newlyCreatedProjectId) {
      setSelectedProjectId(newlyCreatedProjectId);
      setProjectSearchInput(newlyCreatedProjectName || '');
      setShowProjectDropdown(false);
      setFilteredProjects([]);
    }
    fetchProjects();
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

  const handleProjectSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const searchTerm = e.target.value;
    setProjectSearchInput(searchTerm);
    setSelectedProjectId(null);

    if (searchTerm) {
      const filtered = projects.filter(proj =>
        proj.project_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredProjects(filtered);
      setShowProjectDropdown(true);
      const exactMatch = projects.find(proj => proj.project_name.toLowerCase() === searchTerm.toLowerCase());
      if (exactMatch) {
        setSelectedProjectId(exactMatch.id);
      }
    } else {
      setFilteredProjects([]);
      setShowProjectDropdown(false);
    }
  };

  const handleSelectExistingProject = (project: Project) => {
    setProjectSearchInput(project.project_name);
    setSelectedProjectId(project.id);
    setShowProjectDropdown(false);
    setFilteredProjects([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSuccessMessage(null);

    const isFormValid = validateForm(validationRules);
    if (!isFormValid) {
      setSubmitError("Please correct the errors in the form.");
      return;
    }

    setLoading(true);
    setAddingToProject(false);

    try {
      let clientResponse;
      let clientId: string | null = null;
      let orgId: string | null = null;

      if (createNewOrg) {
        if (newlyCreatedOrgId) {
          orgId = newlyCreatedOrgId;
        } else if (formData.organization?.trim()) {
          const { data: newOrgData, error: newOrgError } = await createOrganization({
            name: formData.organization.trim(),
          });
          if (newOrgError) throw new Error(newOrgError.message);
          if (newOrgData && newOrgData.length > 0) orgId = newOrgData[0].id;
        }
      }

      const clientPayload: ClientFormData = { ...formData };
      if (!createNewOrg && selectedOrgId) {
        const selectedOrg = organizations.find(org => org.id === selectedOrgId);
        if (selectedOrg) clientPayload.organization = selectedOrg.name;
      }

      if (client) {
        clientResponse = await updateClient(client.id, clientPayload);
        if (clientResponse.error) throw new Error(clientResponse.error.message);
        clientId = client.id;
      } else {
        clientResponse = await createClient(clientPayload);
        if (clientResponse.error) throw new Error(clientResponse.error.message);
        if (Array.isArray(clientResponse.data) && clientResponse.data.length > 0) {
          clientId = clientResponse.data[0].id;
        } else if (clientResponse.data && (clientResponse.data as any).id) {
          clientId = (clientResponse.data as any).id;
        }
      }

      if (clientId) {
        setCreatedClientId(clientId);
        if (!createNewOrg && selectedOrgId) {
          await addClientToOrganization(selectedOrgId, clientId);
        } else if (createNewOrg && orgId) {
          await addClientToOrganization(orgId, clientId);
        }
      }

      if (addToProject && selectedProjectId && clientId) {
        setAddingToProject(true);
        await addProjectParticipant({ project_id: selectedProjectId, client_id: clientId, role: 'client' });
        setSuccessMessage(`Client successfully ${client ? 'updated' : 'created'} and added to project.`);
      } else {
        setSuccessMessage(`Client successfully ${client ? 'updated' : 'created'}.`);
      }

      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);

    } catch (err: any) {
      setSubmitError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
      setAddingToProject(false);
    }
  };

  const shouldShowCreateNewOrgOption = organizationSearchInput &&
    !organizations.some(org => org.name.toLowerCase() === organizationSearchInput.toLowerCase()) &&
    !filteredOrganizations.some(org => org.name.toLowerCase() === organizationSearchInput.toLowerCase());

  const showMoreDetailsButton = createNewOrg && formData.organization?.trim() && !organizationDetailsAdded;

  const commonInputProps = (fieldName: keyof ClientFormData) => ({
    name: fieldName,
    value: formData[fieldName] || '',
    onChange: handleChange as (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void,
    onBlur: () => markAsTouched(fieldName),
    error: errors[fieldName],
    touched: touched[fieldName],
    requirements: validationRules[fieldName]?.map(r => r.message) || [],
  });

  const footerContent = (
    <div className="flex justify-end space-x-3">
      <FormButton
        type="button"
        variant="primary"
        onClick={handleSubmit}
        isLoading={loading || addingToProject}
        disabled={loading || addingToProject}
      >
        {addingToProject ? 'Adding to project...' : (loading ? 'Saving...' : (client ? 'Update' : 'Save'))}
      </FormButton>
    </div>
  );

  return (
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
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">
              {submitError}
            </div>
          )}
          {successMessage && (
            <div className="mb-4 p-3 bg-green-100 text-green-700 rounded-md text-sm">
              {successMessage}
            </div>
          )}

          <FormInput
            label="Full Name"
            {...commonInputProps('full_name')}
            required
            maxLength={100}
          />
          <FormInput
            label="Email"
            type="email"
            {...commonInputProps('email')}
            required
          />
          <FormInput
            label="Phone Number"
            type="tel"
            {...commonInputProps('phone_number')}
            placeholder="e.g., (123) 456-7890"
          />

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
                      className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm text-blue-600"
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
            {...commonInputProps('job_title')}
            maxLength={100}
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

          {showExtendedFields && (
            <div className="space-y-4 pt-2 border-t border-gray-200 mt-2">
              <FormInput
                label="Mailing Address"
                type="textarea"
                {...commonInputProps('mailing_address')}
                maxLength={255}
              />
              <FormInput
                label="Private Comments"
                type="textarea"
                {...commonInputProps('private_comments')}
                maxLength={1000}
              />
            </div>
          )}

          <div className="border-t border-gray-200 pt-4 mt-2">
            <div className="flex items-center">
              <input
                id="add-to-project"
                type="checkbox"
                checked={addToProject}
                onChange={() => {
                  setAddToProject(!addToProject);
                  if (!addToProject && projects.length === 0) fetchProjects();
                  if (addToProject) {
                    setSelectedProjectId(null);
                    setProjectSearchInput('');
                  }
                }}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label htmlFor="add-to-project" className="ml-2 block text-sm font-medium text-gray-700">
                Add to project
              </label>
            </div>

            {addToProject && (
              <div className="mt-3 ml-6">
                <div className="flex items-end space-x-2">
                  <div className="flex-1 relative" ref={projectInputRef}>
                    <label htmlFor="project-search" className="sr-only">Search Projects</label>
                    <input
                      type="text"
                      id="project-search"
                      placeholder="Search or select a project"
                      value={projectSearchInput}
                      onChange={handleProjectSearchInputChange}
                      onFocus={() => {
                        if (projects.length === 0) fetchProjects();
                        setShowProjectDropdown(true);
                      }}
                      disabled={loadingProjects}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                    />
                    {showProjectDropdown && (projectSearchInput || filteredProjects.length > 0 || loadingProjects) && (
                      <div className="absolute z-20 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                        {loadingProjects && <div className="px-3 py-2 text-sm text-gray-500">Loading projects...</div>}
                        {!loadingProjects && filteredProjects.map(proj => (
                          <div
                            key={proj.id}
                            onClick={() => handleSelectExistingProject(proj)}
                            className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                          >
                            {proj.project_name}
                          </div>
                        ))}
                        {!loadingProjects && !filteredProjects.length && projectSearchInput && (
                          <div className="px-3 py-2 text-sm text-gray-500">No projects found matching "{projectSearchInput}".</div>
                        )}
                      </div>
                    )}

                    {projectError && !loadingProjects && (
                      <p className="mt-1 text-sm text-red-600">{projectError}</p>
                    )}
                  </div>

                  <FormButton
                    type="button"
                    onClick={() => setIsProjectModalOpen(true)}
                    className="text-xs whitespace-nowrap"
                  >
                    New project
                  </FormButton>
                </div>
              </div>
            )}
          </div>
        </div>
      </form>

      {isProjectModalOpen && (
        <NonNavigatingProjectFormModal
          isOpen={isProjectModalOpen}
          onClose={() => setIsProjectModalOpen(false)}
          onSuccess={(id, name) => handleProjectCreated(id, name)}
        />
      )}
      {isOrgModalOpen && (
        <NonNavigatingOrganizationFormModal
          isOpen={isOrgModalOpen}
          onClose={() => {
            setIsOrgModalOpen(false);
            if (createNewOrg && !newlyCreatedOrgId) {
              setOrganizationDetailsAdded(false);
            }
          }}
          onSuccess={(name, id) => {
            handleOrgCreated(name, id);
          }}
          initialName={formData.organization?.trim() || undefined}
        />
      )}
    </Modal>
  );
};

export default EnhancedClientFormModal; 