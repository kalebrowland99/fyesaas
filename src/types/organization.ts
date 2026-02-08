export interface Organization {
  id: string;
  name: string;
  industry?: string;
  phone_number?: string;
  website?: string;
  mailing_address?: string;
  private_comments?: string;
  created_at?: string;
  updated_at?: string;
  user_id?: string;
}

export interface OrganizationFormData {
  name: string;
  industry?: string;
  phone_number?: string;
  website?: string;
  mailing_address?: string;
  private_comments?: string;
}

export interface OrganizationClient {
  id: string;
  organization_id: string;
  client_id: string;
  role?: string;
  created_at?: string;
  updated_at?: string;
}

export interface OrganizationWithClients extends Organization {
  clients?: Array<{
    id: string;
    full_name: string;
    email: string;
    job_title?: string;
    phone_number?: string;
  }>;
} 