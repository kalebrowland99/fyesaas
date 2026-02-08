import React, { useState, useEffect, ChangeEvent } from 'react';
import { Project, PROJECT_TYPES, LEAD_SOURCES, TIMEZONES, ProjectFormData, ProjectType, LeadSource } from '../types/project';
import { createProject, updateProject, ProjectUpdate } from '../lib/projectService';
import Modal from './common/Modal';
import FormInput from './common/FormInput';
import ModernSelect from './common/ModernSelect';
import ModernDatePicker from './common/ModernDatePicker';
import ModernTimePicker from './common/ModernTimePicker';
import FormButton from './common/FormButton';
import useFormValidation, { ValidationRules, ValidationRule } from './common/useFormValidation';

interface NonNavigatingProjectFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  project?: Project;
  onSuccess: (projectId?: string, projectName?: string) => void;
  defaultProjectName?: string;
}

interface ProjectFormState {
  project_name: string;
  project_type: ProjectType | '';
  lead_source?: LeadSource | '';
  timezone?: string | '';
  start_date: string;
  start_time: string;
  end_date?: string;
  end_time?: string;
}

const initialFormState: ProjectFormState = {
  project_name: '',
  project_type: '',
  lead_source: '',
  timezone: '',
  start_date: new Date().toISOString().split('T')[0],
  start_time: '09:00',
  end_date: '',
  end_time: '',
};

const NonNavigatingProjectFormModal: React.FC<NonNavigatingProjectFormModalProps> = ({
  isOpen,
  onClose,
  project,
  onSuccess,
  defaultProjectName,
}) => {
  const {
    formData,
    errors,
    touched,
    rules,
    handleChange: handleValidationChange,
    setFieldValue,
    validateForm,
    resetForm,
    markAsTouched
  } = useFormValidation<ProjectFormState>(initialFormState);

  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showEndDate, setShowEndDate] = useState(false);

  const validationRules: ValidationRules = {
    project_name: [rules.required('Project name is required')],
    project_type: [rules.required('Project type is required')],
    start_date: [rules.required('Start date is required')],
    start_time: [rules.required('Start time is required')],
    end_date: [
      rules.custom((value: any) => {
        if (!showEndDate) return true;
        if (!value) return false;
        if (formData.start_date && value < formData.start_date) {
          return false;
        }
        return true;
      }, 'End date is required and cannot be before start date when active.')
    ],
    end_time: [
      rules.custom((value: any) => {
        if (!showEndDate) return true;
        if (!value) return false;
        return true;
      }, 'End time is required when end date is active.')
    ]
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'project_type') {
      setFieldValue(name, value as ProjectType);
    } else if (name === 'lead_source') {
      setFieldValue(name, value as LeadSource);
    } else {
      handleValidationChange(e);
    }
  };

  const handleSelectChange = (e: { target: { name: string; value: string } }) => {
    const { name, value } = e.target;
    if (name === 'project_type') {
      setFieldValue(name, value as ProjectType);
    } else if (name === 'lead_source') {
      setFieldValue(name, value as LeadSource);
    } else {
      setFieldValue(name, value);
    }
  };

  useEffect(() => {
    if (isOpen) {
      if (project) {
        const projectData: ProjectFormState = {
          project_name: project.project_name,
          project_type: project.project_type as ProjectType || '',
          lead_source: (project.lead_source as LeadSource) || '',
          timezone: project.timezone || '',
          start_date: project.start_date,
          start_time: project.start_time || '09:00',
          end_date: project.end_date || '',
          end_time: project.end_time || '',
        };
        resetForm(projectData);
        setShowEndDate(!!project.end_date);
      } else {
        const formState = {
          ...initialFormState,
          project_name: defaultProjectName || '',
        };
        resetForm(formState);
        setShowEndDate(false);
      }
      setSubmitError(null);
    }
  }, [isOpen, project, resetForm, defaultProjectName]);

  const toggleEndDate = () => {
    const newShowEndDate = !showEndDate;
    setShowEndDate(newShowEndDate);
    if (newShowEndDate) {
      const startDateValue = formData.start_date || new Date().toISOString().split('T')[0];
      const startDate = new Date(startDateValue);
      const endDate = new Date(startDate);
      endDate.setDate(endDate.getDate() + 1);
      setFieldValue('end_date', endDate.toISOString().split('T')[0]);
      setFieldValue('end_time', formData.start_time || '09:00');
    } else {
      setFieldValue('end_date', '');
      setFieldValue('end_time', '');
    }
    markAsTouched('end_date');
    validateForm(validationRules);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSubmitError(null);

    const isFormValid = validateForm(validationRules);
    if (!isFormValid) {
      setSubmitError("Please correct the errors in the form.");
      return;
    }

    setLoading(true);

    const createPayload: ProjectFormData = {
      project_name: formData.project_name,
      project_type: formData.project_type as ProjectType,
      lead_source: formData.lead_source ? formData.lead_source as LeadSource : undefined,
      timezone: formData.timezone || undefined,
      start_date: formData.start_date,
      start_time: formData.start_time || undefined,
      end_date: showEndDate && formData.end_date ? formData.end_date : undefined,
      end_time: showEndDate && formData.end_time ? formData.end_time : undefined,
    };

    try {
      if (project) {
        const updatePayload: ProjectUpdate = { ...createPayload };
        const { error: updateError } = await updateProject(project.id, updatePayload);
        if (updateError) throw new Error(updateError.message || 'Failed to update project');
        onSuccess(project.id, createPayload.project_name);
        onClose();
      } else {
        const { data, error: createError } = await createProject(createPayload);
        if (createError) throw new Error(createError.message || 'Failed to create project');

        let projectId: string | undefined = undefined;
        let projectName: string | undefined = undefined;

        if (Array.isArray(data) && data.length > 0 && data[0].id) {
          projectId = data[0].id;
          projectName = data[0].project_name;
        } else if (data && (data as any).id) {
          projectId = (data as any).id;
          projectName = (data as any).project_name;
        }
        onSuccess(projectId, projectName);
        onClose();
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

  const commonInputProps = (fieldName: keyof ProjectFormState) => ({
    name: fieldName,
    value: formData[fieldName] || '',
    onChange: handleChange,
    onBlur: () => markAsTouched(fieldName),
    error: errors[fieldName],
    touched: touched[fieldName],
    requirements: (validationRules[fieldName] as ValidationRule[])?.map((r: ValidationRule) => r.message).filter(Boolean) || [],
  });

  const projectTypeOptions = PROJECT_TYPES.map(type => ({ label: type, value: type }));
  const leadSourceOptions = LEAD_SOURCES.map(source => ({ label: source, value: source }));
  const timezoneOptions = TIMEZONES.map(zone => ({ label: zone, value: zone }));

  const footerContent = (
    <div className="flex justify-end space-x-3">
      <FormButton
        type="button"
        onClick={handleSubmit}
        variant="primary"
        isLoading={loading}
        disabled={loading}
      >
        {loading ? 'Saving...' : (project ? 'Update Project' : 'Create Project')}
      </FormButton>
    </div>
  );

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={project ? 'Edit Project' : 'New Project'}
      footer={footerContent}
      maxWidth="md"
      autoHeight={true}
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-4">
          {submitError && (
            <div className="mb-4 p-3 bg-red-100 text-red-700 rounded-md text-sm">
              {submitError}
            </div>
          )}

          <FormInput
            label="Name"
            {...commonInputProps('project_name')}
            required
          />

          <ModernSelect
            label="Type"
            name="project_type"
            value={formData.project_type || ''}
            onChange={handleSelectChange}
            onBlur={() => markAsTouched('project_type')}
            options={projectTypeOptions}
            placeholder="Select Project Type"
            required
            error={errors.project_type}
            touched={touched.project_type}
          />

          <ModernSelect
            label="How did this client find you?"
            name="lead_source"
            value={formData.lead_source || ''}
            onChange={handleSelectChange}
            onBlur={() => markAsTouched('lead_source')}
            options={leadSourceOptions}
            placeholder="Select an option"
            error={errors.lead_source}
            touched={touched.lead_source}
          />

          <ModernSelect
            label="Timezone"
            name="timezone"
            value={formData.timezone || ''}
            onChange={handleSelectChange}
            onBlur={() => markAsTouched('timezone')}
            options={timezoneOptions}
            placeholder="Select Timezone"
            error={errors.timezone}
            touched={touched.timezone}
          />

          <div>
            <div className="grid grid-cols-2 gap-4">
              <ModernDatePicker
                label="Start Date"
                name="start_date"
                value={formData.start_date}
                onChange={(date) => setFieldValue('start_date', date)}
                onBlur={() => markAsTouched('start_date')}
                required
                error={errors.start_date}
                touched={touched.start_date}
                containerClassName="mb-0"
              />
              <ModernTimePicker
                label="Start Time"
                name="start_time"
                value={formData.start_time}
                onChange={(time) => setFieldValue('start_time', time)}
                onBlur={() => markAsTouched('start_time')}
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
                className="flex items-center text-black hover:text-gray-800 text-sm focus:outline-none"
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
                onBlur={() => markAsTouched('end_date')}
                error={errors.end_date}
                touched={touched.end_date}
                containerClassName="mb-0"
              />
              <ModernTimePicker
                label="End Time"
                name="end_time"
                value={formData.end_time || ''}
                onChange={(time) => setFieldValue('end_time', time)}
                onBlur={() => markAsTouched('end_time')}
                error={errors.end_time}
                touched={touched.end_time}
                containerClassName="mb-0"
              />
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
};

export default NonNavigatingProjectFormModal; 