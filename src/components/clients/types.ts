export type MainTab = 'contacts' | 'lead-forms' | 'contact-forms';

export type ContactTab = 'all' | 'clients' | 'leads' | 'organizations';

export interface StripeCustomer {
  id: string;
  name?: string;
  email?: string;
  phone?: string;
  created?: number;
  metadata?: Record<string, any>;
} 