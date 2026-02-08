import React, { useState, useEffect } from 'react';
import { Client, ClientFormData } from '../types/client';
import { createClient, updateClient } from '../lib/clientService';
import Modal from './common/Modal';
import FormInput from './common/FormInput';
import FormButton from './common/FormButton';

interface ExampleClientFormModalProps {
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

const ExampleClientFormModal: React.FC<ExampleClientFormModalProps> = ({
    isOpen,
    onClose,
    client,
    onSuccess
}) => {
    const [formData, setFormData] = useState<ClientFormData>(initialFormState);
    const [showExtendedFields, setShowExtendedFields] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Reset form when modal opens/closes or client changes
    useEffect(() => {
        if (isOpen) {
            if (client) {
                // If client exists, we're in edit mode
                setFormData({
                    full_name: client.full_name,
                    email: client.email,
                    phone_number: client.phone_number || '',
                    website: client.website || '',
                    organization: client.organization || '',
                    job_title: client.job_title || '',
                    mailing_address: client.mailing_address || '',
                    private_comments: client.private_comments || ''
                });
                // If any extended fields have data, expand that section
                if (client.mailing_address || client.private_comments) {
                    setShowExtendedFields(true);
                }
            } else {
                // Reset form for new client
                setFormData(initialFormState);
                setShowExtendedFields(false);
            }
            setErrors({});
        }
    }, [isOpen, client]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {};

        if (!formData.full_name.trim()) {
            newErrors.full_name = 'Name is required';
        }

        if (!formData.email.trim()) {
            newErrors.email = 'Email is required';
        } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
            newErrors.email = 'Email is invalid';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!validateForm()) {
            return;
        }

        setLoading(true);

        try {
            if (client) {
                // Update existing client
                const { error } = await updateClient(client.id, formData);
                if (error) throw new Error(error.message);
            } else {
                // Create new client
                const { error } = await createClient(formData);
                if (error) throw new Error(error.message);
            }

            // Success
            onSuccess();
            onClose();
        } catch (err: any) {
            setErrors({ form: err.message || 'An error occurred' });
        } finally {
            setLoading(false);
        }
    };

    // Modal footer buttons
    const footerContent = (
        <div className="flex justify-end space-x-3">
            <FormButton
                variant="secondary"
                onClick={onClose}
                type="button"
            >
                Cancel
            </FormButton>
            <FormButton
                variant="primary"
                onClick={handleSubmit}
                isLoading={loading}
                type="submit"
            >
                {client ? 'Update Client' : 'Add Client'}
            </FormButton>
        </div>
    );

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={client ? 'Edit Client' : 'Add New Client'}
            footer={footerContent}
        >
            {errors.form && (
                <div className="mb-4 p-3 bg-red-100 text-red-700 rounded">
                    {errors.form}
                </div>
            )}

            <form onSubmit={handleSubmit}>
                <FormInput
                    label="Full Name"
                    name="full_name"
                    value={formData.full_name}
                    onChange={handleChange}
                    required
                    error={errors.full_name}
                />

                <FormInput
                    label="Email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                    error={errors.email}
                />

                <FormInput
                    label="Phone Number"
                    name="phone_number"
                    type="tel"
                    value={formData.phone_number}
                    onChange={handleChange}
                />

                <FormInput
                    label="Organization"
                    name="organization"
                    value={formData.organization}
                    onChange={handleChange}
                />

                <FormInput
                    label="Job Title"
                    name="job_title"
                    value={formData.job_title}
                    onChange={handleChange}
                />

                <div className="mt-4 mb-4">
                    <button
                        type="button"
                        className="text-blue-600 hover:text-blue-800"
                        onClick={() => setShowExtendedFields(!showExtendedFields)}
                    >
                        {showExtendedFields ? 'Hide Additional Fields' : 'Show Additional Fields'}
                    </button>
                </div>

                {showExtendedFields && (
                    <>
                        <FormInput
                            label="Mailing Address"
                            name="mailing_address"
                            type="textarea"
                            value={formData.mailing_address}
                            onChange={handleChange}
                        />

                        <FormInput
                            label="Private Comments"
                            name="private_comments"
                            type="textarea"
                            value={formData.private_comments}
                            onChange={handleChange}
                        />
                    </>
                )}
            </form>
        </Modal>
    );
};

export default ExampleClientFormModal; 