import React, { useState, useEffect } from 'react';
import { Project } from '../types/project';
import { getProjectsWithClients } from '../lib/projectService';
// import { IconX, IconPlus, IconFileText } from '@tabler/icons-react';
import { X, Plus, FileText } from 'lucide-react';
// import ProjectFormModal from './ProjectFormModal'; // Old import
import ProjectFormModal from './NonNavigatingProjectFormModal'; // New import
import { supabase } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';
import Spinner from './common/Spinner';
import Modal from './common/Modal';
import Button from './common/Button';
import TextButton from './common/TextButton';

interface ContractFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type SelectionMode = 'existing' | 'new' | null;

const ContractFormModal: React.FC<ContractFormModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<SelectionMode>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      // Get current user info
      supabase.auth.getUser().then(({ data }) => {
        if (data && data.user) {
          setCurrentUser(data.user);
        }
      });

      if (mode === 'existing') {
        loadProjects();
      }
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

  const handleProjectCreated = (projectId: string): void => {
    setIsProjectModalOpen(false);
    setSelectedProject(projectId);
    void handleContinue();
  };

  const handleContinue = async () => {
    if (mode === 'existing' && !selectedProject) {
      setError('Please select a project');
      return;
    }

    setIsLoading(true);
    try {
      const projectId = selectedProject;
      if (!projectId) {
        throw new Error('No project selected');
      }

      // Find the selected project from our list
      const project = projects.find(p => p.id === projectId);
      if (!project) {
        // If we don't have the project in our list (unlikely), load it
        const { data, error } = await supabase
          .from('projects')
          .select('*')
          .eq('id', projectId)
          .single();

        if (error) {
          throw new Error(`Error loading project: ${error.message}`);
        }

        if (!data) {
          throw new Error('Project not found');
        }
      }

      // Update project stage to "PROPOSAL SENT"
      try {
        const { error: updateError } = await supabase
          .from('projects')
          .update({ stage: 'PROPOSAL SENT' })
          .eq('id', projectId);

        if (updateError) {
          console.error('Error updating project stage:', updateError);
        } else {
          console.log('Project stage updated to PROPOSAL SENT');
        }
      } catch (updateErr) {
        console.error('Error in project stage update:', updateErr);
      }

      // Navigate to the new contract builder page
      navigate(`/projects/${projectId}/contract-builder`);

      // Call onSuccess if provided
      if (onSuccess) {
        onSuccess();
      }
    } catch (err) {
      console.error('Error creating contract:', err);
      setError(err instanceof Error ? err.message : 'Failed to create contract');
      setIsLoading(false);
    }
  };

  const resetState = () => {
    setMode(null);
    setSelectedProject(null);
    setError(null);
    setIsLoading(false);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Contract"
      maxWidth="md"
      footer={
        mode === 'existing' ? (
          <div className="flex justify-end">
            <Button
              onClick={handleContinue}
              disabled={!selectedProject || isLoading}
              variant="primary"
            >
              Continue to Contract
            </Button>
          </div>
        ) : mode === 'new' ? (
          <div className="flex justify-end">
          </div>
        ) : null
      }
    >
      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {isLoading && mode !== null ? (
        <div className="flex flex-col items-center justify-center py-8">
          <Spinner size="h-12 w-12" />
          <p className="text-gray-600 mt-2 text-center">Loading...</p>
        </div>
      ) : mode === null ? (
        <div className="space-y-4">
          <p className="text-gray-600 mb-4">
            Choose an option to create a new contract:
          </p>
          <Button
            variant="secondary"
            onClick={() => setMode('existing')}
            className="w-full flex items-center justify-center gap-2 !bg-gray-100 !text-gray-800 hover:!bg-gray-200"
          >
            <FileText className="w-5 h-5" />
            <span>Use Existing Project</span>
          </Button>
          <Button
            variant="secondary"
            onClick={() => setMode('new')}
            className="w-full flex items-center justify-center gap-2 !bg-gray-100 !text-gray-800 hover:!bg-gray-200"
          >
            <Plus className="w-5 h-5" />
            <span>Create New Project</span>
          </Button>
        </div>
      ) : mode === 'existing' ? (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Project
          </label>
          {isLoading ? (
            <div className="flex items-center justify-center py-4">
              <Spinner size="h-8 w-8" />
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-4 text-gray-500">
              No projects found. <TextButton
                onClick={() => setMode('new')}
                className="text-blue-600 hover:underline"
              >
                Create a new project
              </TextButton>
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
        </div>
      ) : mode === 'new' ? (
        <div>
          <p className="text-gray-600 mb-4">
            Create a new project for your contract:
          </p>
          <Button
            onClick={() => setIsProjectModalOpen(true)}
            variant="primary"
            className="w-full flex items-center justify-center gap-2"
          >
            <Plus className="w-5 h-5" />
            <span>Create New Project</span>
          </Button>
        </div>
      ) : null}

      {isProjectModalOpen && (
        <ProjectFormModal
          isOpen={isProjectModalOpen}
          onClose={() => setIsProjectModalOpen(false)}
          onSuccess={(projectId?: string) => {
            if (projectId) {
              setSelectedProject(projectId);
              setIsProjectModalOpen(false);
              setMode('existing');
              loadProjects();
            } else {
              loadProjects().then(() => {
                if (projects.length > 0) {
                  const newProjectId = projects[0].id;
                  setSelectedProject(newProjectId);
                }
              });
            }
          }}
        />
      )}
    </Modal>
  );
};

export default ContractFormModal; 