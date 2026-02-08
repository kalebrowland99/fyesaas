export interface Client {
  id: string;
  full_name: string;
  email: string;
  phone_number?: string;
  website?: string;
  organization?: string;
  job_title?: string;
  mailing_address?: string;
  private_comments?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
}

export interface ClientFormData {
  full_name: string;
  email: string;
  phone_number?: string;
  website?: string;
  organization?: string;
  job_title?: string;
  mailing_address?: string;
  private_comments?: string;
} 