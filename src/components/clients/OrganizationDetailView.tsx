import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Organization } from '../../types/organization';
import { Client } from '../../types/client';
import { getOrganizationWithClients } from '../../lib/organizationService';
import OrganizationFormModal from './OrganizationFormModal';
import ClientFormModal from '../ClientFormModal';
import Spinner from '../common/Spinner';
import FeatureComingSoonModal from '../common/FeatureComingSoonModal';

// Tabs for the organization detail view
enum OrganizationTab {
  Contacts = 'Contacts',
  Details = 'Details'
}

const OrganizationDetailView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [organizationClients, setOrganizationClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<OrganizationTab>(OrganizationTab.Contacts);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(true);

  useEffect(() => {
    if (!id) {
      setError('No organization ID provided');
      setLoading(false);
      return;
    }

    const fetchOrganizationData = async () => {
      try {
        setLoading(true);
        const { data, error } = await getOrganizationWithClients(id);

        if (error) throw new Error(error.message);
        if (!data) throw new Error('Organization not found');

        setOrganization(data);
        setOrganizationClients(data.clients || []);
      } catch (err: any) {
        setError(err.message || 'Failed to load organization');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrganizationData();
  }, [id]);

  const handleTabChange = (tab: OrganizationTab) => {
    setActiveTab(tab);
  };

  const handleEditClick = () => {
    setIsEditModalOpen(true);
  };

  const handleEditSuccess = () => {
    // Reload the organization data
    setIsEditModalOpen(false);
    if (id) {
      fetchOrganizationData();
    }
  };

  const handleAddClient = () => {
    setIsAddClientModalOpen(true);
  };

  const handleClientAdded = () => {
    setIsAddClientModalOpen(false);
    // Refresh the organization data to include the newly added client
    if (id) {
      fetchOrganizationData();
    }
  };

  const fetchOrganizationData = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const { data, error } = await getOrganizationWithClients(id);

      if (error) throw new Error(error.message);
      if (!data) throw new Error('Organization not found');

      setOrganization(data);
      setOrganizationClients(data.clients || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load organization');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    navigate('/dashboard'); // Navigate to dashboard on close
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <Spinner size="h-12 w-12" />
      </div>
    );
  }

  if (error || !organization) {
    return (
      <div className="container mx-auto px-6 py-8">
        <div className="bg-red-50 p-4 rounded-md text-red-700">
          {error || 'Unable to load organization information'}
        </div>
        <button
          onClick={() => navigate('/clients')}
          className="mt-4 px-4 py-2 bg-gray-600 text-white rounded-md hover:bg-gray-700"
        >
          Back to Clients
        </button>
      </div>
    );
  }

  return (
    <FeatureComingSoonModal
      isOpen={isModalOpen}
      onClose={handleCloseModal}
    />
  );
};

export default OrganizationDetailView; 