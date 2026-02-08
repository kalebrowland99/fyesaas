/**
 * User information interface
 */
export interface User {
  id: string;
  email: string;
  displayName?: string;
  avatarUrl?: string;
  website?: string;
  app_metadata: Record<string, any>;
  user_metadata: Record<string, any>;
  aud: string;
  created_at: string;
}

/**
 * Project information interface
 */
export interface Project {
  id: string;
  name: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Client information interface
 */
export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  createdAt: string;
}

/**
 * Payment information interface
 */
export interface Payment {
  id: string;
  amount: number;
  status: 'paid' | 'pending' | 'failed';
  date: string;
  client?: Client;
  project?: Project;
} 