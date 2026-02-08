import { supabase } from './supabase';
import { Organization, OrganizationFormData, OrganizationClient } from '../types/organization';

// Get all organizations for the current user
export const getOrganizations = async () => {
  return await supabase
    .from('organizations')
    .select('*')
    .order('name');
};

// Get a single organization by ID
export const getOrganization = async (id: string) => {
  return await supabase
    .from('organizations')
    .select('*')
    .eq('id', id)
    .single();
};

// Get an organization with its linked clients
export const getOrganizationWithClients = async (id: string) => {
  const { data: organization, error: orgError } = await supabase
    .from('organizations')
    .select('*')
    .eq('id', id)
    .single();

  if (orgError) {
    return { data: null, error: orgError };
  }

  const { data: clientLinks, error: linksError } = await supabase
    .from('organization_clients')
    .select('client_id, role')
    .eq('organization_id', id);

  if (linksError) {
    return { data: organization, error: linksError };
  }

  if (!clientLinks || clientLinks.length === 0) {
    return { data: { ...organization, clients: [] }, error: null };
  }

  const clientIds = clientLinks.map(link => link.client_id);
  
  const { data: clients, error: clientsError } = await supabase
    .from('clients')
    .select('id, full_name, email, job_title, phone_number')
    .in('id', clientIds);

  if (clientsError) {
    return { data: organization, error: clientsError };
  }

  // Add role to each client
  const clientsWithRoles = clients?.map(client => {
    const link = clientLinks.find(link => link.client_id === client.id);
    return {
      ...client,
      role: link?.role
    };
  });

  return {
    data: {
      ...organization,
      clients: clientsWithRoles || []
    },
    error: null
  };
};

// Create a new organization
export const createOrganization = async (organizationData: OrganizationFormData) => {
  // Get the current user ID from the auth session
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return { data: null, error: new Error('User not authenticated') };
  }
  
  // Include the user_id in the organization data
  return await supabase
    .from('organizations')
    .insert([{ ...organizationData, user_id: user.id }])
    .select();
};

// Create an organization and link a client in one operation
export const createOrganizationWithClient = async (
  organizationData: OrganizationFormData,
  clientId: string,
  role?: string
) => {
  // Use the updated createOrganization function which already handles user_id
  const { data: organization, error: orgError } = await createOrganization(organizationData);
  
  if (orgError || !organization || organization.length === 0) {
    return { data: null, error: orgError || new Error('Failed to create organization') };
  }
  
  const orgId = organization[0].id;
  
  // Link the client to the organization
  const { data: link, error: linkError } = await supabase
    .from('organization_clients')
    .insert([
      {
        organization_id: orgId,
        client_id: clientId,
        role: role || 'member'
      }
    ])
    .select();
  
  if (linkError) {
    console.error('Error linking client to organization:', linkError);
    // We don't return here, as the organization was still created successfully
  }
  
  // Update the client's organization field with the new organization name
  const { data: client, error: clientError } = await supabase
    .from('clients')
    .update({ organization: organizationData.name })
    .eq('id', clientId)
    .select();

  if (clientError) {
    console.error('Error updating client organization:', clientError);
  }
  
  return { data: organization, error: null };
};

// Update an existing organization
export const updateOrganization = async (id: string, organizationData: Partial<OrganizationFormData>) => {
  // Get the current organization to check if name has changed
  let nameChanged = false;
  let oldName = '';
  
  if (organizationData.name) {
    const { data: currentOrg, error: getError } = await supabase
      .from('organizations')
      .select('name')
      .eq('id', id)
      .single();
    
    if (!getError && currentOrg && currentOrg.name !== organizationData.name) {
      nameChanged = true;
      oldName = currentOrg.name;
    }
  }
  
  // Update the organization
  const { data, error } = await supabase
    .from('organizations')
    .update(organizationData)
    .eq('id', id)
    .select();
  
  if (error) {
    return { data: null, error };
  }
  
  // If the name changed, update all associated clients
  if (nameChanged) {
    // Get all clients associated with this organization
    const { data: orgClients, error: clientsError } = await supabase
      .from('organization_clients')
      .select('client_id')
      .eq('organization_id', id);
    
    if (!clientsError && orgClients && orgClients.length > 0) {
      const clientIds = orgClients.map(link => link.client_id);
      
      // Update all clients that have the old organization name
      const { error: updateError } = await supabase
        .from('clients')
        .update({ organization: organizationData.name })
        .in('id', clientIds)
        .eq('organization', oldName);
      
      if (updateError) {
        console.error('Error updating clients with new organization name:', updateError);
      }
    }
  }
  
  return { data, error: null };
};

// Delete an organization
export const deleteOrganization = async (id: string) => {
  // Get the organization name first
  const { data: org, error: orgError } = await supabase
    .from('organizations')
    .select('name')
    .eq('id', id)
    .single();
  
  if (orgError) {
    console.error('Error getting organization before deletion:', orgError);
    return { data: null, error: orgError };
  }
  
  // Get all clients associated with this organization
  const { data: orgClients, error: clientsError } = await supabase
    .from('organization_clients')
    .select('client_id')
    .eq('organization_id', id);
  
  if (clientsError) {
    console.error('Error getting organization clients:', clientsError);
    // We still proceed with deletion even if we can't get the clients
  }
  
  // Delete the organization
  const { data, error } = await supabase
    .from('organizations')
    .delete()
    .eq('id', id);
  
  if (error) {
    return { data: null, error };
  }
  
  // Update clients that were associated with this organization
  if (orgClients && orgClients.length > 0 && org) {
    const clientIds = orgClients.map(link => link.client_id);
    
    // Clear the organization field for all affected clients
    const { error: updateError } = await supabase
      .from('clients')
      .update({ organization: null })
      .in('id', clientIds)
      .eq('organization', org.name);
    
    if (updateError) {
      console.error('Error updating clients after organization deletion:', updateError);
    }
  }
  
  return { data, error: null };
};

// Add a client to an organization
export const addClientToOrganization = async (
  organizationId: string,
  clientId: string, 
  role?: string
) => {
  // First, get the organization name
  const { data: organization, error: orgError } = await supabase
    .from('organizations')
    .select('name')
    .eq('id', organizationId)
    .single();
  
  if (orgError) {
    console.error('Error getting organization:', orgError);
    return { data: null, error: orgError };
  }

  // Create the relationship in organization_clients
  const { data: link, error: linkError } = await supabase
    .from('organization_clients')
    .insert([
      {
        organization_id: organizationId,
        client_id: clientId,
        role: role || 'member'
      }
    ]);
  
  if (linkError) {
    console.error('Error linking client to organization:', linkError);
    return { data: null, error: linkError };
  }

  // Update the client's organization field
  const { data: client, error: clientError } = await supabase
    .from('clients')
    .update({ organization: organization.name })
    .eq('id', clientId)
    .select();

  if (clientError) {
    console.error('Error updating client organization:', clientError);
    // We don't return here because the relationship was still created
  }
  
  return { data: link, error: null };
};

// Remove a client from an organization
export const removeClientFromOrganization = async (
  organizationId: string,
  clientId: string
) => {
  // Remove the relationship from organization_clients
  const { data: link, error: linkError } = await supabase
    .from('organization_clients')
    .delete()
    .eq('organization_id', organizationId)
    .eq('client_id', clientId);
  
  if (linkError) {
    console.error('Error removing client from organization:', linkError);
    return { data: null, error: linkError };
  }
  
  // Check if client is part of any other organization
  const { data: otherOrgs, error: checkError } = await supabase
    .from('organization_clients')
    .select('organization_id')
    .eq('client_id', clientId);
    
  if (checkError) {
    console.error('Error checking other organizations:', checkError);
    // We don't return here, as the client was still removed from the organization
  }
  
  // If client has no other organizations, clear the organization field
  if (!otherOrgs || otherOrgs.length === 0) {
    const { data: client, error: clientError } = await supabase
      .from('clients')
      .update({ organization: null })
      .eq('id', clientId)
      .select();
      
    if (clientError) {
      console.error('Error updating client organization field:', clientError);
    }
  } else {
    // Client is still part of another organization, let's update it to the first one
    const { data: primaryOrg, error: orgError } = await supabase
      .from('organizations')
      .select('name')
      .eq('id', otherOrgs[0].organization_id)
      .single();
      
    if (orgError) {
      console.error('Error getting other organization:', orgError);
    } else if (primaryOrg) {
      // Update client's organization field to the other organization
      const { error: updateError } = await supabase
        .from('clients')
        .update({ organization: primaryOrg.name })
        .eq('id', clientId);
        
      if (updateError) {
        console.error('Error updating client to other organization:', updateError);
      }
    }
  }
  
  return { data: link, error: null };
};

// Get all clients for an organization
export const getOrganizationClients = async (organizationId: string) => {
  const { data: links, error: linksError } = await supabase
    .from('organization_clients')
    .select('client_id')
    .eq('organization_id', organizationId);
  
  if (linksError || !links || links.length === 0) {
    return { data: [], error: linksError };
  }
  
  const clientIds = links.map(link => link.client_id);
  
  return await supabase
    .from('clients')
    .select('*')
    .in('id', clientIds);
}; 