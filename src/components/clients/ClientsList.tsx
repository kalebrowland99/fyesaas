import React, { useState, useEffect } from 'react';
import { Client } from '../../types/client';
import { getClients, deleteClient } from '../../lib/clientService';
import { getClientProjects } from '../../lib/participantService';
import ClientFormModal from '../ClientFormModal';
import { useNavigate } from 'react-router-dom';
import { Project } from '../../types/project';
import { getProjects, getProjectsWithClients } from '../../lib/projectService';
import { addProjectParticipant } from '../../lib/participantService';
import ProjectFormModal from '../ProjectFormModal';
import EmptyState from '../common/EmptyState';
import { NoContactsIcon } from './icons';
import Spinner from '../common/Spinner';
import { toast } from "react-hot-toast";
import Button from "../common/Button";
import ConfirmDeleteDialog from "../common/ConfirmDeleteDialog";

// Extended Client interface with projects
interface ClientWithProjects extends Client {
  projects?: Array<{
    id: string;
    project_name: string;
    project_type: string;
    stage: string;
  }>;
}

// Project selection modal component
interface ProjectSelectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientId: string;
  clientName: string;
}

// Define selection mode type
type SelectionMode = 'existing' | 'new' | null;

const ProjectSelectionModal: React.FC<ProjectSelectionModalProps> = ({
  isOpen, onClose, clientId, clientName
}) => {
  const [mode, setMode] = useState<SelectionMode>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      // Reset state when modal opens
      setMode(null);
      setSelectedProject(null);
      setError(null);
      setSuccess(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && mode === 'existing') {
      loadProjects();
    }
  }, [isOpen, mode]);

  const loadProjects = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const { data, error } = await getProjectsWithClients();
      if (error) {
        throw new Error(`Error loading projects: ${error.message}`);
      }
      setProjects(data || []);
    } catch (err) {
      console.error('Error loading projects:', err);
      setError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddToProject = async () => {
    if (!selectedProject) {
      setError('Please select a project');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const { data, error } = await addProjectParticipant({
        project_id: selectedProject,
        client_id: clientId,
        role: 'client'
      });

      if (error) throw error;

      setSuccess(`${clientName} has been added to the project`);
      setTimeout(() => {
        onClose();
      }, 2000);
    } catch (err) {
      console.error('Error adding client to project:', err);
      setError(err instanceof Error ? err.message : 'Failed to add client to project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProjectCreated = (projectId?: string) => {
    if (projectId) {
      setSelectedProject(projectId);
      setIsProjectModalOpen(false);
      // Add client to the newly created project
      void handleAddToProject();
    } else {
      // Fallback to reloading projects if no ID is provided
      setIsProjectModalOpen(false);
      setMode('existing');
      loadProjects();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Add to Project</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            &times;
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-100 text-green-700 rounded">
            {success}
          </div>
        )}

        {!mode ? (
          <div>
            <p className="mb-4 text-gray-700">
              Choose how you want to add <span className="font-medium">{clientName}</span> to a project:
            </p>

            <div className="grid grid-cols-1 gap-3 mb-4">
              <button
                onClick={() => setMode('existing')}
                className="flex items-center p-4 border border-gray-300 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors"
              >
                <div className="rounded-full bg-blue-100 p-2 mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                  </svg>
                </div>
                <div className="text-left">
                  <div className="font-medium">Use Existing Project</div>
                  <div className="text-sm text-gray-500">Add to one of your current projects</div>
                </div>
              </button>

              <button
                onClick={() => setIsProjectModalOpen(true)}
                className="flex items-center p-4 border border-gray-300 rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-colors"
              >
                <div className="rounded-full bg-green-100 p-2 mr-3">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <div className="text-left">
                  <div className="font-medium">Create New Project</div>
                  <div className="text-sm text-gray-500">Set up a new project for this client</div>
                </div>
              </button>
            </div>
          </div>
        ) : mode === 'existing' ? (
          <div>
            <div className="mb-4 flex items-center">
              <button
                onClick={() => setMode(null)}
                className="mr-2 text-gray-500 hover:text-gray-700"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h3 className="font-medium">Select a Project</h3>
            </div>

            {isLoading ? (
              <div className="text-center py-4">
                <Spinner size="h-8 w-8" />
              </div>
            ) : projects.length === 0 ? (
              <div className="text-center py-4 text-gray-500">
                No projects found. <button
                  onClick={() => setIsProjectModalOpen(true)}
                  className="text-blue-600 hover:underline"
                >
                  Create a new project
                </button>
              </div>
            ) : (
              <div className="max-h-60 overflow-y-auto mb-4 border border-gray-200 rounded-md">
                {projects.map(project => (
                  <label
                    key={project.id}
                    className={`flex items-center p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-200 last:border-b-0 ${selectedProject === project.id ? 'bg-blue-50' : ''}`}
                  >
                    <input
                      type="radio"
                      name="project"
                      className="mr-3"
                      checked={selectedProject === project.id}
                      onChange={() => setSelectedProject(project.id)}
                    />
                    <div>
                      <div className="font-medium">{project.project_name}</div>
                      <div className="text-sm text-gray-500">
                        {project.client_name || 'No client'} • {project.project_type}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setMode(null)}
                className="mr-3 px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleAddToProject}
                disabled={isSubmitting || isLoading || projects.length === 0 || !selectedProject}
                className={`px-4 py-2 rounded-md shadow-sm text-sm font-medium text-white 
                  ${isSubmitting || isLoading || projects.length === 0 || !selectedProject
                    ? 'bg-blue-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700'
                  }`}
              >
                {isSubmitting ? (
                  <>
                    <Spinner size="h-5 w-5" />
                    <span className="ml-2">Adding...</span>
                  </>
                ) : 'Add to Project'}
              </button>
            </div>
          </div>
        ) : null}

        {isProjectModalOpen && (
          <ProjectFormModal
            isOpen={isProjectModalOpen}
            onClose={() => setIsProjectModalOpen(false)}
            onSuccess={handleProjectCreated}
          />
        )}
      </div>
    </div>
  );
};

// Update the component interface to include searchQuery
interface ClientsListProps {
  filterType?: string;
  searchQuery?: string;
}

const ClientsList: React.FC<ClientsListProps> = ({ filterType, searchQuery }) => {
  const [clients, setClients] = useState<ClientWithProjects[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const navigate = useNavigate();
  const [projectModalClient, setProjectModalClient] = useState<Client | null>(null);
  const [loadingProjects, setLoadingProjects] = useState(false);

  const fetchClients = async () => {
    setLoading(true);
    try {
      const { data, error } = await getClients();
      if (error) throw new Error(error.message);

      // Filter clients based on filterType and searchQuery
      let filteredData = data || [];

      // Apply filterType if provided
      if (filterType) {
        console.log(`Filtering by type: ${filterType}`);
        // No actual filtering for now, just use all clients
      }

      // Apply search query if provided
      if (searchQuery && searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        filteredData = filteredData.filter(client =>
          client.full_name.toLowerCase().includes(query) ||
          (client.email && client.email.toLowerCase().includes(query)) ||
          (client.organization && client.organization.toLowerCase().includes(query)) ||
          (client.phone_number && client.phone_number.includes(query)) ||
          (client.job_title && client.job_title.toLowerCase().includes(query))
        );
      }

      setClients(filteredData);

      // Once we have clients, fetch projects for each client
      if (filteredData.length > 0) {
        fetchProjectsForClients(filteredData);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch clients');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProjectsForClients = async (clientsList: Client[]) => {
    setLoadingProjects(true);

    try {
      const clientsWithProjects = [...clientsList];

      // Fetch projects for each client
      for (let i = 0; i < clientsWithProjects.length; i++) {
        const client = clientsWithProjects[i];
        const { data: projects } = await getClientProjects(client.id);

        if (projects && projects.length > 0) {
          clientsWithProjects[i] = {
            ...client,
            projects
          } as ClientWithProjects;
        }
      }

      setClients(clientsWithProjects);
    } catch (err) {
      console.error('Error fetching client projects:', err);
    } finally {
      setLoadingProjects(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, [filterType, searchQuery]);

  const handleAddClient = () => {
    setSelectedClient(null);
    setIsModalOpen(true);
  };

  const handleEditClient = (client: Client) => {
    setSelectedClient(client);
    setIsModalOpen(true);
  };

  const handleDeleteClient = async (id: string) => {
    try {
      const { error } = await deleteClient(id);
      if (error) throw new Error(error.message);
      setClients(clients.filter(client => client.id !== id));
      setConfirmDelete(null);
    } catch (err: any) {
      setError(err.message || 'Failed to delete client');
      console.error(err);
    }
  };

  const handleViewDetails = (client: Client) => {
    navigate(`/clients/${client.id}`);
  };

  const handleProjectClick = (projectId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/projects/${projectId}`);
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center p-8">
        <Spinner size="h-8 w-8" />
        <p className="mt-2 text-gray-600">Loading clients...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {error && (
        <div className="p-4 bg-red-50 text-red-700">
          {error}
          <button
            className="ml-2 text-red-700 underline"
            onClick={() => setError(null)}
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center">
          <Spinner size="h-8 w-8" />
          <p className="mt-2 text-gray-600">Loading clients...</p>
        </div>
      ) : clients.length === 0 ? (
        <EmptyState
          icon={<NoContactsIcon />}
          description={filterType === 'lead' ? "No leads found for your current filter." : "No contacts found. Add your first contact or import multiple contacts to get started."}
          buttonText={!filterType ? "Add Your First Contact" : undefined}
          onButtonClick={!filterType ? handleAddClient : undefined}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Organization
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Phone
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  Job Title
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {clients.map((client, index) => (
                <tr
                  key={client.id}
                  className={`hover:bg-gray-50 cursor-pointer ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                  onClick={() => handleViewDetails(client)}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{client.full_name}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{client.organization || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{client.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{client.phone_number || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{client.job_title || '-'}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEditClient(client);
                        }}
                        className="text-gray-500 hover:text-blue-600 transition-colors"
                        title="Edit Client"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setProjectModalClient(client);
                        }}
                        className="text-gray-500 hover:text-green-600 transition-colors"
                        title="Add to Project"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setConfirmDelete(client.id);
                        }}
                        className="text-gray-500 hover:text-red-600 transition-colors"
                        title="Delete Client"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirmation dialog */}
      <ConfirmDeleteDialog
        isOpen={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) {
            handleDeleteClient(confirmDelete);
            setConfirmDelete(null);
          }
        }}
        itemName={clients.find(c => c.id === confirmDelete)?.full_name}
        title="Delete Client"
      />

      {/* Client form modal */}
      <ClientFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        client={selectedClient || undefined}
        onSuccess={() => {
          setIsModalOpen(false);
          fetchClients();
        }}
      />

      {/* Project Selection Modal */}
      {projectModalClient && (
        <ProjectSelectionModal
          isOpen={Boolean(projectModalClient)}
          onClose={() => setProjectModalClient(null)}
          clientId={projectModalClient.id}
          clientName={projectModalClient.full_name}
        />
      )}
    </div>
  );
};

export default ClientsList; 