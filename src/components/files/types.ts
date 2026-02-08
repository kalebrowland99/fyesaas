// Type definitions extracted from FilesPage.tsx

// Stripe product interfaces
export interface StripePrice {
  id: string;
  unit_amount: number;
  currency: string;
  product: string;
}

export interface StripeProduct {
  id: string;
  name: string;
  active: boolean;
  description?: string;
  default_price?: string | StripePrice;
  prices?: StripePrice[];
  images?: string[];
  metadata?: Record<string, string>;
  created: number;
}

// Form interface for questionnaires
export interface Form {
  id: string;
  name: string;
  user_id: string;
  created_at: string;
  updated_at: string | null;
  is_published: boolean;
  form_type?: 'contact' | 'lead' | 'questionnaire';
}

// File type definition
export interface FileItem {
  id: string;
  project_id?: string;
  file_name: string;
  file_path?: string;
  file_type?: string;
  file_size: number;
  file_url?: string;
  file_category?: string;
  actions?: string;
  sent?: string;
  status?: string;
  signatureStatus?: string;
  clients?: string;
  project?: string;
  type?: 'invoice' | 'contract' | 'service' | 'questionnaire';
  created_at: string;
  amount?: number;
  currency?: string;
  stripe_url?: string;
  is_stripe_invoice?: boolean;
  is_stripe_product?: boolean;
  is_questionnaire_form?: boolean;
  description?: string;
  image_url?: string;
}

// Interface matching the contracts table structure (add more fields if needed)
export interface DbContract {
    id: string;
    project_id: string | null;
    title: string;
    status: string | null;
    signatures: any | null; // Adjust type based on actual JSONB structure
    pdf_url: string | null;
    created_at: string;
    // Add user_id, client_id etc. if needed for mapping
}

// Interface for contract signatures (needed fields)
export interface ContractSignatureInfo {
  contract_id: string;
  signing_url: string;
}

// Tab options type
export type TabOption = 'all' | 'invoices' | 'contracts' | 'services' | 'questionnaires'; 