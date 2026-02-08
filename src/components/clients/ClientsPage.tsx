import React, { useState, useEffect, useCallback } from 'react';
import { ClientsList } from './index';
import ClientFormModal from '../ClientFormModal';
import EnhancedClientFormModal from '../EnhancedClientFormModal';
import DatabaseFixHelper from '../DatabaseFixHelper';
import AuthDebugHelper from '../AuthDebugHelper';
import { useNavigate, useLocation } from 'react-router-dom';
import InvoiceFormModal from '../InvoiceFormModal';
import { supabase } from '../../lib/supabase';
import OrganizationFormModal from './OrganizationFormModal';
import OrganizationsList from './OrganizationsList';
import SurveySubmissionsList from '../SurveySubmissionsList';
import { MainTab, ContactTab, StripeCustomer } from './types';
import { formatDate, getLeadName, getLeadEmail, getLeadPhone } from './utils';
import {
  StripeCustomersList,
  LeadFormsList,
  ContactFormsList,
  LeadsList,
  OrganizationsTab
} from './components';
import CollapsibleSection from '../common/CollapsibleSection';
import FeatureComingSoonModal from '../common/FeatureComingSoonModal';

const ClientsPage: React.FC = () => {
  const navigate = useNavigate();
  const [isModalOpen, setIsModalOpen] = useState(true);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isOrganizationModalOpen, setIsOrganizationModalOpen] = useState(false);
  const [showDatabaseFix, setShowDatabaseFix] = useState(false);
  const [showAuthDebug, setShowAuthDebug] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeMainTab, setActiveMainTab] = useState<MainTab>('contacts');
  const [activeContactTab, setActiveContactTab] = useState<ContactTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [stripeCustomers, setStripeCustomers] = useState<StripeCustomer[]>([]);
  const [stripeConnected, setStripeConnected] = useState(false);
  const [loadingStripeCustomers, setLoadingStripeCustomers] = useState(false);
  const [stripeError, setStripeError] = useState<string | null>(null);

  // State for all lead submissions
  const [allLeadSubmissions, setAllLeadSubmissions] = useState<any[]>([]);
  const [loadingAllLeads, setLoadingAllLeads] = useState(false);
  const [leadsError, setLeadsError] = useState<string | null>(null);

  const handleFixComplete = () => {
    // Force a refresh of the ClientsList component
    setRefreshKey(prev => prev + 1);
  };

  const handleCreateInvoice = () => {
    // Open the InvoiceFormModal
    setIsInvoiceModalOpen(true);
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    // Increment refresh key to trigger a re-render of the ClientsList
    setRefreshKey(prev => prev + 1);
  };

  // Check Stripe Connect status
  const checkStripeStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('stripe_connect_accounts')
        .select('*')
        .single();

      if (error) {
        console.error('Error checking Stripe status:', error);
        setStripeConnected(false);
        return;
      }

      setStripeConnected(!!data);

      if (data) {
        // If connected to Stripe, fetch customers
        fetchStripeCustomers();
      }
    } catch (error) {
      console.error('Error checking Stripe status:', error);
      setStripeConnected(false);
    }
  };

  // Fetch Stripe customers
  const fetchStripeCustomers = async () => {
    try {
      setLoadingStripeCustomers(true);
      setStripeError(null);

      // Call Supabase function to get Stripe customers
      const { data, error } = await supabase.functions.invoke('stripe-customers', {
        method: 'GET'
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data && Array.isArray(data.customers)) {
        setStripeCustomers(data.customers);
      } else {
        setStripeCustomers([]);
      }
    } catch (error: any) {
      console.error('Error fetching Stripe customers:', error);
      setStripeError(error.message || 'Failed to fetch customers from Stripe');
      setStripeCustomers([]);
    } finally {
      setLoadingStripeCustomers(false);
    }
  };

  // Fetch all lead submissions for the 'all' tab
  const fetchAllLeadSubmissions = async () => {
    try {
      setLoadingAllLeads(true);
      setLeadsError(null);
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError || !userData?.user?.id) {
        setLoadingAllLeads(false);
        setLeadsError(userError?.message || 'User not found');
        return;
      }
      const { data: formsData, error: formsError } = await supabase
        .from('forms')
        .select('id') // Only need IDs
        .eq('user_id', userData.user.id)
        .eq('form_type', 'lead');

      if (formsError) throw formsError;
      if (!formsData || formsData.length === 0) {
        setAllLeadSubmissions([]);
        setLoadingAllLeads(false);
        return;
      }

      const formIds = formsData.map(form => form.id);
      const { data: submissionsData, error: submissionsError } = await supabase
        .from('form_submissions')
        .select('*, forms:form_id(name)') // Keep original selection for LeadsList compatibility
        .in('form_id', formIds)
        .order('created_at', { ascending: false });

      if (submissionsError) throw submissionsError;

      setAllLeadSubmissions(submissionsData || []);
    } catch (error: any) {
      console.error('Error fetching all lead submissions:', error);
      setLeadsError(error.message || 'Failed to fetch lead submissions');
      setAllLeadSubmissions([]);
    } finally {
      setLoadingAllLeads(false);
    }
  };

  // Fetch leads when 'all' tab is active
  useEffect(() => {
    if (activeMainTab === 'contacts' && activeContactTab === 'all') {
      fetchAllLeadSubmissions();
    }
  }, [activeMainTab, activeContactTab]);

  // Check Stripe status on component mount
  useEffect(() => {
    if (activeContactTab === 'clients' || activeContactTab === 'all') {
      checkStripeStatus();
    }
  }, [activeContactTab]);

  // Clear Stripe data when switching away from clients or all tab
  useEffect(() => {
    if (activeContactTab !== 'clients' && activeContactTab !== 'all') {
      setStripeCustomers([]);
    }
  }, [activeContactTab]);

  const handleCloseModal = () => {
    setIsModalOpen(false);
    navigate('/dashboard'); // Navigate to dashboard on close
  };

  return (
    <FeatureComingSoonModal
      isOpen={isModalOpen}
      onClose={handleCloseModal}
    />
  );
};

export default ClientsPage; 