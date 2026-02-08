import React from 'react';
import OrganizationsList from '../OrganizationsList'; // Adjusted path

interface OrganizationsTabProps {
  searchQuery: string;
}

const OrganizationsTab: React.FC<OrganizationsTabProps> = ({ searchQuery }) => (
  <div>
    <OrganizationsList searchQuery={searchQuery} />
  </div>
);

export default OrganizationsTab; 