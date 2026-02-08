import React, { useState, useEffect } from 'react';
import { Project, PROJECT_TYPES, LEAD_SOURCES, TIMEZONES, ProjectFormData } from '../types/project';
import { createProject, updateProject } from '../lib/projectService';
import { useNavigate } from 'react-router-dom';
import Modal from './common/Modal';
import FormInput from './common/FormInput';
import ModernSelect from './common/ModernSelect';
import ModernDatePicker from './common/ModernDatePicker';
import ModernTimePicker from './common/ModernTimePicker';
import FormButton from './common/FormButton';
import useFormValidation, { ValidationRules } from './common/useFormValidation';

interface ProjectFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  project?: Project;
  onSuccess: (projectId?: string) => void;
  fromContractFlow?: boolean;
}

const initialFormState: ProjectFormData = {
  project_name: '',
  project_type: PROJECT_TYPES[0],
  lead_source: undefined,
  timezone: undefined,
  start_date: new Date().toISOString().split('T')[0],
  start_time: '09:00',
  end_date: undefined,
  end_time: undefined,
};

const ProjectFormModal: React.FC<ProjectFormModalProps> = ({
  isOpen,
  onClose,
  project,
  onSuccess,
  fromContractFlow = false
}) => {
  const {
    formData,
    errors,
    touched,
    rules,
    handleChange,
    validateForm,
    resetForm,
    setFieldValue
  } = useFormValidation<ProjectFormData>(initialFormState);

  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showEndDate, setShowEndDate] = useState(false);
  const navigate = useNavigate();

  // Define validation rules
  const validationRules: ValidationRules = {
    project_name: [
      rules.required('Project name is required'),
      rules.maxLength(150, 'Project name must be less than 150 characters')
    ],
    project_type: [rules.required('Project type is required')],
    start_date: [rules.required('Start date is required')],
    start_time: [rules.required('Start time is required')],
    end_date: [
      rules.custom((value) => {
        if (!showEndDate || !value) return true; // Only validate if end date is shown and has value
        return new Date(value) >= new Date(formData.start_date);
      }, 'End date must be on or after start date')
    ],
  };

  useEffect(() => {
    if (isOpen) {
      if (project) {
        resetForm({
          project_name: project.project_name,
          project_type: project.project_type as any, // Use any as in original ProjectFormState
          lead_source: project.lead_source as ProjectFormData['lead_source'] || undefined,
          timezone: project.timezone || undefined,
          start_date: project.start_date,
          start_time: project.start_time || '09:00',
          end_date: project.end_date || undefined,
          end_time: project.end_time || undefined,
        });
        setShowEndDate(!!project.end_date);
      } else {
        resetForm(initialFormState);
        setShowEndDate(false);
      }
      setSubmitError(null);
    }
  }, [isOpen, project, resetForm]);

  const handleLocalChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    handleChange(e); // Use the hook's handleChange
  };

  const handleSelectChange = (e: { target: { name: string; value: string } }) => {
    const syntheticEvent = {
      target: {
        name: e.target.name,
        value: e.target.value,
      },
    } as React.ChangeEvent<HTMLSelectElement>;
    handleChange(syntheticEvent);
  };

  const toggleEndDate = () => {
    const newShowEndDate = !showEndDate;
    setShowEndDate(newShowEndDate);
    if (!newShowEndDate) {
      // Clear end dates when toggling off
      setFieldValue('end_date', undefined);
      setFieldValue('end_time', undefined);
    } else {
      // Default end date to start date + 1 day
      const startDate = new Date(formData.start_date);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 1);
      setFieldValue('end_date', endDate.toISOString().split('T')[0]);
      setFieldValue('end_time', formData.start_time);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const isValid = validateForm(validationRules);
    if (!isValid) {
      return;
    }

    setLoading(true);
    setSubmitError(null);

    // Ensure end dates are undefined when not shown
    const submitData = showEndDate
      ? formData
      : { ...formData, end_date: undefined, end_time: undefined };

    try {
      if (project) {
        // Update existing project
        const { error } = await updateProject(project.id, submitData);
        if (error) throw new Error(error.message || 'Failed to update project');

        // Call onSuccess with the existing project ID
        onSuccess(project.id);
        onClose();
      } else {
        // Create new project
        const { data, error } = await createProject(submitData);
        if (error) throw new Error(error.message || 'Failed to create project');

        // Extract the project ID
        let projectId = null;
        if (Array.isArray(data) && data.length > 0 && data[0].id) {
          projectId = data[0].id;
        } else if (data && typeof data === 'object' && 'id' in data) { // Check if data is an object and has id
          projectId = (data as { id: string }).id;
        }

        if (fromContractFlow && projectId) {
          // Navigate to contract builder with this project
          navigate(`/projects/${projectId}/contract-builder`);
        } else if (onSuccess) {
          onSuccess(projectId);
        }

        onClose();

        // Navigate to the project detail page
        if (projectId && !fromContractFlow) { // Avoid navigation if in contract flow
          window.location.href = `/projects/${projectId}?new=true`;
          return; // Early return to prevent duplicate onSuccess/onClose calls
        }
      }
    } catch (err) {
      if (err instanceof Error) {
        setSubmitError(err.message);
      } else {
        setSubmitError('An unknown error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const footerContent = (
    <div className="flex justify-end space-x-3">
      <FormButton variant="primary" onClick={handleSubmit} isLoading={loading} type="submit">
        {project ? 'Update Project' : 'Create Project'}
      </FormButton>
    </div>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={project ? 'Edit Project' : 'New Project'}
      footer={footerContent}
      maxWidth="lg" // Reverting to lg as per user preference for ClientFormModal's perceived size
      autoHeight={true}
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-6">
          {submitError && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
              {submitError}
            </div>
          )}

          <FormInput
            label="Name"
            name="project_name"
            value={formData.project_name}
            onChange={handleLocalChange}
            required
            error={errors.project_name}
            touched={touched.project_name}
            requirements={['Project name is required', 'Max 150 characters']}
          />

          <ModernSelect
            label="Type"
            name="project_type"
            value={formData.project_type}
            onChange={handleSelectChange}
            options={PROJECT_TYPES.map(type => ({ value: type, label: type }))}
            required
            error={errors.project_type}
            touched={touched.project_type}
          />

          <ModernSelect
            label="How did this client find you?"
            name="lead_source"
            value={formData.lead_source || ''}
            onChange={handleSelectChange}
            options={LEAD_SOURCES.map(source => ({ value: source, label: source }))}
          />

          <ModernSelect
            label="Timezone"
            name="timezone"
            value={formData.timezone || ''}
            onChange={handleSelectChange}
            options={TIMEZONES.map(tz => ({ value: tz, label: tz }))}
          />

          <div>
            <div className="grid grid-cols-2 gap-4">
              <ModernDatePicker
                label="Start Date"
                name="start_date"
                value={formData.start_date || new Date().toISOString().split('T')[0]}
                onChange={(date) => setFieldValue('start_date', date)}
                required
                error={errors.start_date}
                touched={touched.start_date}
                containerClassName="mb-0"
              />
              <ModernTimePicker
                label="Start Time"
                name="start_time"
                value={formData.start_time || '09:00'}
                onChange={(time) => setFieldValue('start_time', time)}
                required
                error={errors.start_time}
                touched={touched.start_time}
                containerClassName="mb-0"
              />
            </div>

            <div className="mt-2">
              <button
                type="button"
                onClick={toggleEndDate}
                className="text-black hover:text-gray-800 flex items-center text-sm"
              >
                <span className="mr-1 text-lg">{showEndDate ? '−' : '+'}</span>
                {showEndDate ? 'Remove End Date' : 'Add End Date'}
              </button>
            </div>
          </div>

          {showEndDate && (
            <div className="grid grid-cols-2 gap-4 -mt-1">
              <ModernDatePicker
                label="End Date"
                name="end_date"
                value={formData.end_date || ''}
                onChange={(date) => setFieldValue('end_date', date)}
                error={errors.end_date}
                touched={touched.end_date}
                containerClassName="mb-0"
              />
              <ModernTimePicker
                label="End Time"
                name="end_time"
                value={formData.end_time || ''}
                onChange={(time) => setFieldValue('end_time', time)}
                containerClassName="mb-0"
              />
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default ProjectFormModal; 