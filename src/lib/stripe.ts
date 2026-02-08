/// <reference types="vite/client" />

// Stripe integration configuration
import { RedirectToCheckoutOptions } from '@stripe/stripe-js';

// Get the publishable key from environment variables with fallback
export const STRIPE_PUBLISHABLE_KEY = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_51QfuDvE1aRSVF4Vx1ZsHYDMKEwp7y5U5fWdEhqp25ySnin9PNBFBCLTSh84ca1I4ew3JmvqCQ48m9lmqi9HUtFDR00HtnWlUPS';

// Your product price ID from Stripe test dashboard
export const PRICE_ID = 'price_1RdlAoE1aRSVF4VxRksrUHTp';

// Types for payment data
export interface StripeBalance {
  available: number;
  pending: number;
  currency: string;
}

export interface StripeTransaction {
  id: string;
  amount: number;
  status: 'succeeded' | 'pending' | 'failed';
  created: number;
  currency: string;
  description: string | null;
  customer: string | null;
  type: 'charge' | 'refund' | 'payout' | 'other';
}

export interface StripePayout {
  id: string;
  amount: number;
  status: 'paid' | 'pending' | 'in_transit' | 'canceled' | 'failed';
  arrival_date: number;
  created: number;
  currency: string;
  description: string | null;
}

// Add a new interface for Stripe invoices
export interface StripeInvoice {
  id: string;
  status: 'draft' | 'open' | 'paid' | 'uncollectible' | 'void';
  amount_due: number;
  amount_paid?: number;
  currency: string;
  customer: string;
  customer_name?: string;
  created: number;
  due_date?: number;
  collection_method?: string;
  total: number;
  description?: string;
}

export interface StripeDashboardData {
  balance: StripeBalance;
  recentTransactions: StripeTransaction[];
  upcomingPayouts: StripePayout[];
  connectStatus: {
    connected: boolean;
    charges_enabled?: boolean;
    payouts_enabled?: boolean;
    details_submitted?: boolean;
    requirements?: any;
    error?: string;
  };
}

// Function to get checkout parameters for client-side checkout
export const getCheckoutParams = (): RedirectToCheckoutOptions => {
  return {
    lineItems: [
      {
        price: PRICE_ID,
        quantity: 1,
      },
    ],
    mode: 'subscription',
    // Trial period should be configured on the Stripe product/price in dashboard
    successUrl: `${window.location.origin}/dashboard?success=true&checkout_completed=true`,
    cancelUrl: `${window.location.origin}/dashboard?canceled=true`,
  };
};

// IMPORTANT: In a real application, these values should be environment variables
// and the actual checkout session creation should happen server-side

// This would be a server-side function in a real application
export const createCheckoutSession = async () => {
  try {
    // In a real implementation, this would be a server-side API call that would:
    // 1. Create a checkout session with your secret key
    // 2. Configure the trial period
    // 3. Return just the session ID to the client
    
    // For demo purposes, we'll simulate the response
    // In production, NEVER expose your secret key in client-side code
    
    return {
      id: 'cs_test_mockSessionId',
      // This is a mock session ID - in reality, this would be created server-side
    };
  } catch (error) {
    console.error('Error creating checkout session:', error);
    throw error;
  }
};

// For a real implementation, this verification would happen on the server
export const verifyPaymentStatus = async (sessionId: string) => {
  try {
    // In a real implementation, you would use your secret key to 
    // verify the payment status with the Stripe API
    return { status: 'complete' };
  } catch (error) {
    console.error('Error verifying payment status:', error);
    throw error;
  }
};

// Function to initiate Stripe Connect onboarding
// Note: This function is deprecated - we now use our own backend server
export const initiateStripeConnect = async () => {
  console.warn('initiateStripeConnect is deprecated. Use the Connect Stripe button in the UI instead.');
  throw new Error('This function is deprecated. Please use the Connect Stripe button.');
};

// Function to check Stripe Connect account status
// Note: This function is deprecated - we now use our own backend server
export const checkStripeConnectStatus = async () => {
  console.warn('checkStripeConnectStatus is deprecated. The app now uses the backend server.');
  return { 
    connected: false, 
    error: 'This function is deprecated. Please use the new backend API.',
    details_submitted: false,
    charges_enabled: false,
    payouts_enabled: false
  };
};

// Function to fetch Stripe dashboard data (balance, transactions, payouts)
// Note: This function is deprecated - we now use our own backend server
export const fetchStripeDashboardData = async (): Promise<StripeDashboardData> => {
  console.warn('fetchStripeDashboardData is deprecated. The app now uses the backend server.');
  return {
    balance: { available: 0, pending: 0, currency: 'usd' },
    recentTransactions: [],
    upcomingPayouts: [],
    connectStatus: { 
      connected: false, 
      error: 'This function is deprecated. Please use the new backend API.'
    }
  };
};

// Format currency based on locale and currency
export const formatCurrency = (amount: number, currency = 'usd'): string => {
  // Important: This function expects amount to be in dollars (or the relevant currency unit),
  // NOT in cents. Conversion from cents to dollars should happen before calling this function.
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2
  }).format(amount);
};

// Function to get friendly date format for Stripe timestamps
export const formatStripeDate = (timestamp: number): string => {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
};

// Function to fetch invoices and categorize them by status
// Note: This function is deprecated - we now use our own backend server
export const fetchStripeInvoices = async (): Promise<{ 
  paid: StripeInvoice[], 
  upcoming: StripeInvoice[], 
  overdue: StripeInvoice[] 
}> => {
  console.warn('fetchStripeInvoices is deprecated. The app now uses the backend server.');
  return { paid: [], upcoming: [], overdue: [] };
};

// Function to create an invoice via Stripe Connect
// Note: This function is deprecated - we now use our own backend server
export const createStripeInvoice = async (customerId: string, priceId: string, description?: string, quantity: number = 1) => {
  console.warn('createStripeInvoice is deprecated. The app now uses the backend server.');
  throw new Error('This function is deprecated. Please use the new backend API.');
}; 