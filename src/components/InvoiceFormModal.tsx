import React, { useState, useEffect } from 'react';
import { Project } from '../types/project';
import { getProjectsWithClients } from '../lib/projectService';
// import { IconX, IconPlus, IconCreditCard } from '@tabler/icons-react';
import {
  X,
  Plus,
  CreditCard
} from "lucide-react";
// import ProjectFormModal from './ProjectFormModal'; // Old import
import ProjectFormModal from './NonNavigatingProjectFormModal'; // New import
import { createStripeInvoiceSession } from '../lib/invoiceService';
import { supabase } from '../lib/supabase';
import Spinner from './common/Spinner';
import Modal from './common/Modal';
import Button from './common/Button';
import TextButton from './common/TextButton';
import InternalInvoiceCreationModal from './invoices/InternalInvoiceCreationModal';
import FormInput from './common/FormInput';
import FormButton from './common/FormButton';

interface InvoiceFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInvoiceSuccessfullyCreated?: () => void; // Optional: To refresh parent page data
}

type SelectionMode = 'existing' | 'new' | null;

const InvoiceFormModal: React.FC<InvoiceFormModalProps> = ({ isOpen, onClose, onInvoiceSuccessfullyCreated }) => {
  console.log('[InvoiceFormModal] Props received:', { isOpen });
  const [mode, setMode] = useState<SelectionMode>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false); // For button loading state
  const [isProjectsLoading, setIsProjectsLoading] = useState(false); // For loading projects
  const [error, setError] = useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [projectOption, setProjectOption] = useState<'new' | 'existing'>('new');
  const [newProjectName, setNewProjectName] = useState('');

  // State for the InternalInvoiceCreationModal
  const [showInternalInvoiceModal, setShowInternalInvoiceModal] = useState(false);
  const [currentClientId, setCurrentClientId] = useState<string | null>(null);
  const [currentClientName, setCurrentClientName] = useState<string | null>(null);
  const [currentClientEmail, setCurrentClientEmail] = useState<string | null>(null);

  // Load projects when modal opens
  useEffect(() => {
    if (isOpen) {
      loadProjects();
    }
  }, [isOpen]);

  const loadProjects = async () => {
    setIsProjectsLoading(true);
    setError(null);
    console.log('[InvoiceFormModal] loadProjects called.');
    try {
      const { data, error } = await getProjectsWithClients();
      if (error) {
        throw new Error(`Error loading projects: ${error.message}`);
      }
      setProjects(data || []);
    } catch (err) {
      console.error('[InvoiceFormModal] Error loading projects:', err);
      setError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setIsProjectsLoading(false);
      console.log('[InvoiceFormModal] loadProjects finished.');
    }
  };

  const handleProjectCreated = async (projectId?: string, projectName?: string): Promise<void> => {
    console.log('[InvoiceFormModal] handleProjectCreated, projectId:', projectId);
    setIsProjectModalOpen(false);
    
    if (!projectId) {
      setError('Project creation failed - no project ID returned.');
      return;
    }
    
    setSelectedProject(projectId);
    setProjectOption('existing');
    
    // Continue with the invoice flow using the newly created project
    await handleContinue(projectId);
  };

  const handleSaveFile = async () => {
    setError(null);
    if (projectOption === 'new') {
      if (!newProjectName.trim()) {
        setError('Project name is required.');
        return;
      }
      // Open the project creation modal, passing the name
      setIsProjectModalOpen(true);
      return;
    } else if (projectOption === 'existing') {
      if (!selectedProject) {
        setError('Please select a project.');
        return;
      }
      await handleContinue(selectedProject);
    }
  };

  const handleContinue = async (projectId: string) => {
    console.log('[InvoiceFormModal] handleContinue called. Project ID:', projectId);
    
    setIsLoading(true);
    setError(null);

    try {
      // --- Client Participant Check (Essential Business Logic) ---
      console.log('[InvoiceFormModal] Checking for client participant for project:', projectId);
      const { data: participantData, error: participantError } = await supabase
        .from('project_participants')
        .select('client_id')
        .eq('project_id', projectId)
        .limit(1)
        .single();

      if (participantError || !participantData?.client_id) {
        console.error('[InvoiceFormModal] Error fetching project participant or no client linked:', participantError);
        setError('This project has no client participant. Please add a client to the project before creating an invoice.');
        setIsLoading(false);
        return;
      }
      
      const clientId = participantData.client_id;
      console.log('[InvoiceFormModal] Found client_id:', clientId);
      setCurrentClientId(clientId);

      // Fetch client details to ensure we have proper billing information
      console.log('[InvoiceFormModal] Fetching client details for client_id:', clientId);
      const { data: clientDetails, error: clientDetailsError } = await supabase
        .from('clients')
        .select('full_name, email')
        .eq('id', clientId)
        .single();

      if (clientDetailsError || !clientDetails) {
        console.error('[InvoiceFormModal] Error fetching client details:', clientDetailsError);
        // Still proceed but warn the user
        setCurrentClientName(null);
        setCurrentClientEmail(null);
        console.warn('[InvoiceFormModal] Proceeding without client details - they will be fetched from the database during invoice creation.');
      } else {
        console.log('[InvoiceFormModal] Client details fetched:', clientDetails);
        setCurrentClientName(clientDetails.full_name);
        setCurrentClientEmail(clientDetails.email);
      }
      // --- End Client Participant Check ---

      // Update project stage to "PROPOSAL SENT"
      try {
        const { error: updateError } = await supabase
          .from('projects')
          .update({ stage: 'PROPOSAL SENT' })
          .eq('id', projectId);

        if (updateError) {
          console.warn('[InvoiceFormModal] Non-fatal: Error updating project stage:', updateError);
        } else {
          console.log('[InvoiceFormModal] Project stage updated to PROPOSAL SENT for project:', projectId);
        }
      } catch (updateErr) {
        console.error('[InvoiceFormModal] Error in project stage update:', updateErr);
      }

      // Open the Internal Invoice Creation Modal
      console.log('[InvoiceFormModal] Opening InternalInvoiceCreationModal with props:', { projectId, currentClientId, currentClientName, currentClientEmail });
      setSelectedProject(projectId);
      setShowInternalInvoiceModal(true);
      setIsLoading(false);
      // Do NOT call handleClose() here for the outer modal, internal modal will handle its own closure
      // and then trigger the full close via onInvoiceSuccessfullyCreated or its own onClose.

    } catch (err: any) {
      console.error('Error in handleContinue:', err);
      setError(err.message || 'Failed to proceed with invoice creation.');
      setIsLoading(false);
    }
  };

  const resetState = () => {
    setProjectOption('new');
    setNewProjectName('');
    setSelectedProject(null);
    setError(null);
    setIsLoading(false);
    setIsProjectsLoading(false);
    setShowInternalInvoiceModal(false);
    setCurrentClientId(null);
    setCurrentClientName(null);
    setCurrentClientEmail(null);
    console.log('[InvoiceFormModal] State reset.');
  };

  const handleClose = () => {
    console.log('[InvoiceFormModal] handleClose called.');
    resetState();
    onClose();
  };

  // Handle radio button changes with state clearing
  const handleProjectOptionChange = (option: 'new' | 'existing') => {
    setProjectOption(option);
    setError(null); // Clear any errors
    
    if (option === 'new') {
      setSelectedProject(null); // Clear selected project when switching to new
    } else {
      setNewProjectName(''); // Clear project name when switching to existing
    }
  };

  // This will be called by InternalInvoiceCreationModal upon successful invoice creation
  const handleInternalInvoiceCreated = (invoiceId: string, invoiceUrl?: string) => {
    console.log('[InvoiceFormModal] handleInternalInvoiceCreated called with invoiceId:', invoiceId, 'invoiceUrl:', invoiceUrl);
    setShowInternalInvoiceModal(false); // Close the internal modal
    // Optionally, call parent page's callback to refresh data or show success message
    if (onInvoiceSuccessfullyCreated) {
      console.log('[InvoiceFormModal] Calling onInvoiceSuccessfullyCreated callback.');
      onInvoiceSuccessfullyCreated();
    }
    handleClose(); // Close this (InvoiceFormModal) as well
    // Potentially show a success message with invoiceId and invoiceUrl here if needed
  };

  if (!isOpen) return null;

  return (
    <>
      <Modal
        isOpen={isOpen && !showInternalInvoiceModal}
        onClose={handleClose}
        title="Where would you like to save your invoice?"
        titleSize="md"
        maxWidth="lg"
        footer={
          (projectOption === 'existing' && selectedProject) || (projectOption === 'new' && newProjectName.trim()) ? (
            <div className="flex justify-end space-x-3">
              <FormButton
                onClick={handleSaveFile}
                variant="primary"
                isLoading={isLoading}
                disabled={isLoading}
                className="px-8 py-3 font-semibold rounded-lg text-base"
                style={{ minWidth: 140 }}
              >
                {isLoading ? <Spinner size="sm" /> : 'Create In-App Invoice'}
              </FormButton>
            </div>
          ) : null
        }
      >
        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {error}
          </div>
        )}

        <div className="space-y-4">
          {/* Modern radio group */}
          <div className="flex gap-6 justify-start mb-8">
            <label className="flex items-center gap-2 cursor-pointer select-none text-sm">
              <input
                type="radio"
                name="projectOption"
                value="new"
                checked={projectOption === 'new'}
                onChange={() => handleProjectOptionChange('new')}
                className="accent-black w-4 h-4 border-2 border-gray-300"
              />
              <span className="font-medium text-gray-900 text-base">New project</span>
            </label>
            <label className={`flex items-center gap-2 select-none text-sm ${projects.length === 0 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}> 
              <input
                type="radio"
                name="projectOption"
                value="existing"
                checked={projectOption === 'existing'}
                onChange={() => {
                  if (projects.length > 0) {
                    handleProjectOptionChange('existing');
                  }
                }}
                className="accent-black w-4 h-4 border-2 border-gray-300"
                disabled={projects.length === 0}
              />
              <span className="font-medium text-gray-900 text-base">Existing project</span>
            </label>
          </div>
          {projectOption === 'new' && (
            <div>
              <FormInput
                label=""
                name="project_name"
                value={newProjectName}
                onChange={e => setNewProjectName(e.target.value)}
                placeholder="Project name"
              />
              <div className="text-xs text-gray-400 mt-1">Your invoice file will be saved in a new project.</div>
              <div className="flex items-center gap-2 mt-4">
                <span className="text-lg" role="img" aria-label="light bulb">💡</span>
                <span className="text-xs text-gray-500">Projects are used to organize invoices, and client info.</span>
              </div>
            </div>
          )}
          {projectOption === 'existing' && (
            <div>
              {isProjectsLoading ? (
                <div className="flex items-center justify-center py-4">
                  <Spinner size="h-8 w-8" />
                </div>
              ) : projects.length === 0 ? (
                <div className="text-center py-4 text-gray-500 text-base">
                  No projects found.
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
                        className="mr-3 accent-black w-4 h-4"
                        checked={selectedProject === project.id}
                        onChange={() => setSelectedProject(project.id)}
                      />
                      <div>
                        <div className="font-medium text-base text-gray-900">{project.project_name}</div>
                        <div className="text-sm text-gray-500">
                          {project.client_name || 'No client'} • {project.project_type}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
              <div className="flex items-center gap-2 mt-4">
                <span className="text-lg" role="img" aria-label="light bulb">💡</span>
                <span className="text-xs text-gray-500">Projects are used to organize communications, files, and client info.</span>
              </div>
            </div>
          )}
        </div>
      </Modal>
      
      {/* Project Creation Modal */}
      {isProjectModalOpen && (
        <ProjectFormModal
          isOpen={isProjectModalOpen}
          onClose={() => setIsProjectModalOpen(false)}
          onSuccess={handleProjectCreated}
        />
      )}
      
      {/* Internal Invoice Creation Modal */}
      {selectedProject && currentClientId && showInternalInvoiceModal && (
        <InternalInvoiceCreationModal
          isOpen={showInternalInvoiceModal}
          onClose={() => setShowInternalInvoiceModal(false)}
          projectId={selectedProject}
          clientId={currentClientId}
          clientName={currentClientName || undefined}
          clientEmail={currentClientEmail || undefined}
          onInvoiceCreated={handleInternalInvoiceCreated}
        />
      )}
    </>
  );
};

export default InvoiceFormModal; 