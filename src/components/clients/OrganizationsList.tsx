import React, { useState, useEffect } from 'react';
import { Organization } from '../../types/organization';
import { getOrganizations, deleteOrganization } from '../../lib/organizationService';
import { useNavigate } from 'react-router-dom';
import OrganizationFormModal from './OrganizationFormModal';
import EmptyState from '../common/EmptyState';
import { NoOrganizationsIcon } from './icons';
import Spinner from '../common/Spinner';

interface OrganizationsListProps {
  searchQuery?: string;
}

const OrganizationsList: React.FC<OrganizationsListProps> = ({ searchQuery }) => {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [selectedOrganization, setSelectedOrganization] = useState<Organization | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchOrganizations();
  }, [searchQuery]);

  const fetchOrganizations = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error } = await getOrganizations();

      if (error) {
        throw new Error(error.message);
      }

      // Filter by search query if provided
      let filteredData = data || [];
      if (searchQuery && searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase().trim();
        filteredData = filteredData.filter((org: Organization) =>
          org.name.toLowerCase().includes(query) ||
          (org.industry && org.industry.toLowerCase().includes(query)) ||
          (org.website && org.website.toLowerCase().includes(query)) ||
          (org.phone_number && org.phone_number.includes(query))
        );
      }

      setOrganizations(filteredData);
    } catch (err) {
      console.error('Error fetching organizations:', err);
      setError(err instanceof Error ? err.message : 'Failed to load organizations');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = (organization: Organization) => {
    // Navigate to organization details page instead of just logging
    navigate(`/organizations/${organization.id}`);
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await deleteOrganization(id);

      if (error) {
        throw new Error(error.message);
      }

      // Remove from local state
      setOrganizations(organizations.filter(org => org.id !== id));
      setConfirmDelete(null);
    } catch (err) {
      console.error('Error deleting organization:', err);
      setError(err instanceof Error ? err.message : 'Failed to delete organization');
    }
  };

  const handleEditOrganization = (organization: Organization) => {
    setSelectedOrganization(organization);
    setIsEditModalOpen(true);
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center p-8">
        <Spinner size="h-8 w-8" />
        <p className="mt-2 text-gray-600">Loading organizations...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 text-red-700 rounded-lg">
        {error}
        <button
          className="ml-2 text-red-700 underline"
          onClick={() => setError(null)}
        >
          Dismiss
        </button>
      </div>
    );
  }

  if (organizations.length === 0) {
    // If there was a search query, it means no results for the search
    if (searchQuery && searchQuery.trim() !== '') {
      return (
        <EmptyState
          icon={<NoOrganizationsIcon />}
          description={`No organizations found matching "${searchQuery}".`}
        />
      );
    }
    // Otherwise, no organizations exist at all
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <EmptyState
          icon={<NoOrganizationsIcon />}
          description="No organizations yet. Create your first organization to get started."
          buttonText="Add Organization"
          onButtonClick={() => {
            setSelectedOrganization(null);
            setIsEditModalOpen(true);
          }}
        />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                Industry
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                Phone
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                Website
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {organizations.map((organization, index) => (
              <tr
                key={organization.id}
                className={`hover:bg-gray-50 cursor-pointer ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                onClick={() => handleViewDetails(organization)}
              >
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="font-medium text-gray-900">{organization.name}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{organization.industry || '-'}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="text-sm text-gray-900">{organization.phone_number || '-'}</div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {organization.website ? (
                    <a
                      href={organization.website.startsWith('http') ? organization.website : `https://${organization.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:text-blue-800 hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {organization.website.replace(/^https?:\/\//, '')}
                    </a>
                  ) : (
                    <span className="text-gray-500">-</span>
                  )}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-right">
                  <div className="flex justify-end space-x-4">
                    {/* Edit Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEditOrganization(organization);
                      }}
                      className="text-gray-500 hover:text-blue-600 transition-colors"
                      title="Edit Organization"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>

                    {/* Delete Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmDelete(organization.id);
                      }}
                      className="text-gray-500 hover:text-red-600 transition-colors"
                      title="Delete Organization"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Confirmation dialog */}
      {confirmDelete && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={(e) => {
            e.stopPropagation();
            setConfirmDelete(null);
          }}
        >
          <div
            className="bg-white p-6 rounded-lg max-w-sm mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-medium mb-2">Confirm Delete</h3>
            <p className="mb-4">
              Are you sure you want to delete <span className="font-semibold">
                {organizations.find(org => org.id === confirmDelete)?.name}
              </span>?
              This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(confirmDelete)}
                className="px-4 py-2 text-white bg-red-600 rounded-md hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit/Create Organization Modal */}
      <OrganizationFormModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        organization={selectedOrganization || undefined}
        onSuccess={() => {
          setIsEditModalOpen(false);
          fetchOrganizations();
        }}
      />
    </div>
  );
};

export default OrganizationsList; 