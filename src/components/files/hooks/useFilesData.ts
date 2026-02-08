import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../../../lib/supabase'; // Adjusted path up one level
import { fetchStripeInvoices, formatCurrency, formatStripeDate } from '../../../lib/stripe'; // Adjusted path up one level
import * as FileTypes from '../types'; // Import types from sibling folder
import {
  getSignatureStatus,
  convertStripeInvoiceToFileItem,
  guessCategoryFromName,
  guessFileType,
  mapCategoryToType,
  // getActionsByType, // Let's keep this in the component for now if it depends on UI state
  // formatFileSize, // Let's keep this in the component
  // sortByDateDesc // Keep sorting logic in component for now
} from '../utils'; // Corrected import path for utils

// Define the return type of the hook
interface UseFilesDataReturn {
  files: FileTypes.FileItem[];
  dbContracts: FileTypes.FileItem[];
  stripeInvoices: FileTypes.FileItem[];
  stripeProducts: FileTypes.FileItem[];
  questionnaires: FileTypes.FileItem[];
  signingUrlMap: Map<string, string>;
  isLoading: boolean;
  isLoadingDbContracts: boolean;
  isLoadingStripeInvoices: boolean;
  isLoadingStripeProducts: boolean;
  isLoadingQuestionnaires: boolean;
  hasAttemptedLoadQuestionnaires: boolean;
  hasAttemptedLoadDbContracts: boolean;
  hasAttemptedLoadStripeInvoices: boolean;
  hasAttemptedLoadStripeProducts: boolean;
  error: string | null;
  dbContractsError: string | null;
  stripeError: string | null;
  stripeProductsError: string | null;
  questionnairesError: string | null;
  // Expose loading functions if they need to be triggered from component
  loadStripeInvoices: () => Promise<void>;
  loadStripeProducts: () => Promise<void>;
  loadQuestionnaires: () => Promise<void>;
  // Potentially expose loadFiles/loadDbContracts too if refresh needed
  loadFiles: () => Promise<void>;
  loadDbContracts: () => Promise<void>;
}

export function useFilesData(): UseFilesDataReturn {
  // --- State Variables --- 
  const [files, setFiles] = useState<FileTypes.FileItem[]>([]);
  const [dbContracts, setDbContracts] = useState<FileTypes.FileItem[]>([]);
  const [stripeInvoices, setStripeInvoices] = useState<FileTypes.FileItem[]>([]);
  const [stripeProducts, setStripeProducts] = useState<FileTypes.FileItem[]>([]);
  const [questionnaires, setQuestionnaires] = useState<FileTypes.FileItem[]>([]);
  const [signingUrlMap, setSigningUrlMap] = useState<Map<string, string>>(new Map());

  // Loading states
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingDbContracts, setIsLoadingDbContracts] = useState(false);
  const [isLoadingStripeInvoices, setIsLoadingStripeInvoices] = useState(false);
  const [isLoadingStripeProducts, setIsLoadingStripeProducts] = useState(false);
  const [isLoadingQuestionnaires, setIsLoadingQuestionnaires] = useState(false);
  // Track if initial load attempted
  const [hasAttemptedLoadQuestionnaires, setHasAttemptedLoadQuestionnaires] = useState(false);
  const [hasAttemptedLoadDbContracts, setHasAttemptedLoadDbContracts] = useState(false);
  const [hasAttemptedLoadStripeInvoices, setHasAttemptedLoadStripeInvoices] = useState(false);
  const [hasAttemptedLoadStripeProducts, setHasAttemptedLoadStripeProducts] = useState(false);

  // Error states
  const [error, setError] = useState<string | null>(null);
  const [dbContractsError, setDbContractsError] = useState<string | null>(null);
  const [stripeError, setStripeError] = useState<string | null>(null);
  const [stripeProductsError, setStripeProductsError] = useState<string | null>(null);
  const [questionnairesError, setQuestionnairesError] = useState<string | null>(null);

  // --- Data Fetching Functions (wrapped in useCallback) ---

  const loadFiles = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      console.log("useFilesData: Fetching from project_files table...");
      const { data: tableFiles, error: tableError } = await supabase
        .from('project_files')
        .select('*, projects(project_name, client_name)');

      let allFiles: FileTypes.FileItem[] = [];
      const isTableMissing = tableError && (tableError.code === '404' || tableError.message?.includes('does not exist'));
      if (tableError && !isTableMissing) { throw tableError; }
      else if (tableFiles && tableFiles.length > 0) {
        const mappedFiles = tableFiles.map(file => {
          const projectName = file.projects?.project_name ?? file.project_id ?? 'N/A';
          const clientName = file.projects?.client_name ?? 'N/A';
          const fileCategory = file.file_category || guessCategoryFromName(file.file_name);
          return {
            id: file.id,
            project_id: file.project_id,
            file_name: file.file_name,
            file_path: file.file_path,
            file_type: file.file_type || guessFileType(file.file_name),
            file_size: file.file_size || 0,
            file_url: file.file_url,
            file_category: fileCategory,
            created_at: file.created_at,
            sent: new Date(file.created_at).toLocaleDateString(),
            status: 'SENT',
            type: mapCategoryToType(fileCategory),
            clients: clientName,
            project: projectName,
            // actions: getActionsByType(mapCategoryToType(fileCategory)) // Keep actions logic in component for now
          } as FileTypes.FileItem;
        });
        // Filter out any files categorized as 'contract' from this source
        const filteredFiles = mappedFiles.filter(file => file.file_category !== 'contract');
        allFiles = [...filteredFiles]; // Use the filtered list
      }
      setFiles(allFiles);
    } catch (err: any) {
      console.error('useFilesData: Error loading files:', err);
      setError('Failed to load files.');
    } finally {
      setIsLoading(false);
    }
  }, []); // Empty dependency array for useCallback

  const loadDbContracts = useCallback(async () => {
    setIsLoadingDbContracts(true);
    setHasAttemptedLoadDbContracts(true); // Mark load attempt
    setDbContractsError(null);
    setSigningUrlMap(new Map());
    const newPreviewUrlMap = new Map<string, string>(); // Create map for preview URLs
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Fetch contracts and signatures (including preview URL)
      const [contractsResponse, signaturesResponse] = await Promise.all([
        supabase.from('contracts').select('id, project_id, title, status, signatures, pdf_url, created_at, projects(project_name, client_name)').order('created_at', { ascending: false }),
        supabase.from('contract_signatures').select('contract_id, signing_url, preview_pdf_url') // Added preview_pdf_url
      ]);

      // Process Signatures (populate both maps)
      const { data: signaturesData, error: signaturesError } = signaturesResponse;
      const newSigningUrlMap = new Map<string, string>();
      if (signaturesError) { console.error("Error fetching contract signatures for FilesPage:", signaturesError); }
      else if (signaturesData) {
        signaturesData.forEach((sig: { contract_id: string, signing_url: string | null, preview_pdf_url: string | null }) => { // Updated type
          if (sig.contract_id) {
            if (sig.signing_url) {
              newSigningUrlMap.set(sig.contract_id, sig.signing_url);
            }
            if (sig.preview_pdf_url) { // Populate preview map
              newPreviewUrlMap.set(sig.contract_id, sig.preview_pdf_url);
            }
          }
        });
      }
      setSigningUrlMap(newSigningUrlMap);

      // Process Contracts (use preview map for fallback)
      const { data, error } = contractsResponse;
      if (error) throw error;

      if (data) {
        const mappedContracts = data.map((contract: any) => {
          const projectName = contract.projects?.project_name ?? 'N/A';
          const clientName = contract.projects?.client_name ?? 'N/A';
          return {
            id: contract.id,
            project_id: contract.project_id ?? undefined,
            file_name: contract.title,
            file_path: contract.pdf_url || newPreviewUrlMap.get(contract.id) || undefined, // Fallback logic
            file_type: 'application/pdf',
            file_size: 0,
            file_url: contract.pdf_url || newPreviewUrlMap.get(contract.id) || undefined, // Fallback logic
            file_category: 'contract',
            type: 'contract',
            created_at: contract.created_at,
            sent: new Date(contract.created_at).toLocaleDateString(),
            status: contract.status?.toUpperCase() || 'UNKNOWN',
            signatureStatus: getSignatureStatus(contract),
            clients: clientName,
            project: projectName,
            // actions: getActionsByType('contract') // Keep actions logic in component for now
          } as FileTypes.FileItem;
        });
        setDbContracts(mappedContracts);
      } else {
        setDbContracts([]);
      }
    } catch (err: any) {
      console.error('useFilesData: Error loading DB contracts:', err);
      setDbContractsError('Failed to load contracts.');
    } finally {
      setIsLoadingDbContracts(false);
    }
  }, []); // Empty dependency array for useCallback

  const loadStripeInvoices = useCallback(async () => {
    setIsLoadingStripeInvoices(true);
    setHasAttemptedLoadStripeInvoices(true); // Mark load attempt
    setStripeError(null);
    try {
      const invoicesData = await fetchStripeInvoices();
      const allInvoices = [
        ...invoicesData.paid.map((inv: any) => convertStripeInvoiceToFileItem(inv, 'PAID')),
        ...invoicesData.upcoming.map((inv: any) => convertStripeInvoiceToFileItem(inv, 'OPEN')),
        ...invoicesData.overdue.map((inv: any) => convertStripeInvoiceToFileItem(inv, 'OVERDUE')),
      ];
      setStripeInvoices(allInvoices);
    } catch (err: any) {
      console.error('useFilesData: Error loading Stripe invoices:', err);
      setStripeError('Failed to load Stripe invoices.');
    } finally {
      setIsLoadingStripeInvoices(false);
    }
  }, []); // Empty dependency array for useCallback

  const loadStripeProducts = useCallback(async () => {
    setIsLoadingStripeProducts(true);
    setHasAttemptedLoadStripeProducts(true); // Mark load attempt
    setStripeProductsError(null);
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
      if (!supabaseUrl) throw new Error('Supabase URL is not defined');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');
      const timestamp = new Date().getTime();
      const url = `${supabaseUrl}/functions/v1/stripe-invoice?resource=products&t=${timestamp}`;
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${session.access_token}`, 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error(`Failed to fetch products: ${response.status} ${response.statusText}`);
      const data = await response.json();
      if (!data.data || !Array.isArray(data.data)) { setStripeProducts([]); return; }

      const productItems = data.data
        .filter((product: FileTypes.StripeProduct) => product.active)
        .map((product: FileTypes.StripeProduct) => {
          let amount: number | undefined, currency: string | undefined;
          if (typeof product.default_price === 'object' && product.default_price !== null) { amount = product.default_price.unit_amount / 100; currency = product.default_price.currency; }
          else if (product.prices && product.prices.length > 0) { amount = product.prices[0].unit_amount / 100; currency = product.prices[0].currency; }
          return {
            id: product.id,
            file_name: product.name,
            file_size: 0,
            created_at: new Date(product.created * 1000).toISOString(),
            sent: formatStripeDate(product.created * 1000),
            status: product.active ? 'ACTIVE' : 'INACTIVE',
            description: product.description || '',
            clients: '—',
            project: '—',
            type: 'service',
            // actions: getActionsByType('service'), // Keep actions logic in component
            amount,
            currency,
            stripe_url: `https://dashboard.stripe.com/products/${product.id}`,
            is_stripe_product: true,
            image_url: product.images && product.images.length > 0 ? product.images[0] : undefined
          } as FileTypes.FileItem;
        });
      setStripeProducts(productItems);
    } catch (err: any) {
      console.error('useFilesData: Error loading Stripe products:', err);
      setStripeProductsError('Failed to load Stripe products.');
    } finally {
      setIsLoadingStripeProducts(false);
    }
  }, []); // Empty dependency array for useCallback

  const loadQuestionnaires = useCallback(async () => {
    console.log("loadQuestionnaires: Called");
    setIsLoadingQuestionnaires(true);
    setHasAttemptedLoadQuestionnaires(true); // Mark load attempt
    console.log("loadQuestionnaires: Set loading TRUE, attempted TRUE");
    setQuestionnairesError(null);
    try {
      console.log("loadQuestionnaires: Entering TRY block");
      const { data: { session } } = await supabase.auth.getSession();
      console.log("loadQuestionnaires: Got session:", !!session);
      if (!session || !session.user) throw new Error('Not authenticated or user not found');
      const userId = session.user.id;
      console.log("loadQuestionnaires: User ID:", userId);

      console.log("loadQuestionnaires: Fetching from forms table for user:", userId);
      const { data, error } = await supabase
        .from('forms')
        .select('*')
        .eq('form_type', 'questionnaire')
        .eq('user_id', userId) // Filter by current user's ID
        .order('updated_at', { ascending: false });
      console.log("loadQuestionnaires: Fetch complete. Error:", error, "Data:", data);

      if (error) throw error;

      if (data && data.length > 0) {
        console.log(`loadQuestionnaires: Found ${data.length} questionnaires. Mapping...`);
        const formItems = data.map((form: FileTypes.Form) => ({ // Map data
          id: form.id,
          file_name: form.name,
          file_size: 0,
          created_at: form.created_at,
          sent: new Date(form.created_at).toLocaleDateString(),
          status: form.is_published ? 'PUBLISHED' : 'DRAFT',
          clients: '—',
          project: '—',
          type: 'questionnaire',
          file_url: `/public/${form.id}`,
          is_questionnaire_form: true,
          description: 'Client questionnaire'
        } as FileTypes.FileItem));
        setQuestionnaires(formItems);
        console.log("loadQuestionnaires: Set questionnaires state with mapped data.");
      } else {
        console.log("loadQuestionnaires: No questionnaires found or data array empty. Setting empty array.");
        setQuestionnaires([]);
      }
    } catch (err: any) {
      console.error('useFilesData: Error loading questionnaires:', err);
      console.log("loadQuestionnaires: Entering CATCH block");
      setQuestionnairesError('Failed to load questionnaires.');
      setQuestionnaires([]); // Set empty array on error too
    } finally {
      console.log("loadQuestionnaires: Entering FINALLY block");
      setIsLoadingQuestionnaires(false);
      console.log("loadQuestionnaires: Set loading FALSE");
    }
  }, []); // Empty dependency array for useCallback

  // --- Initial Data Load Effect ---
  useEffect(() => {
    loadFiles();
    loadDbContracts();
    // We could potentially load others here too, or let the tab trigger them
  }, [loadFiles, loadDbContracts]); // Depend on the useCallback functions

  // --- Return Values ---
  return {
    files,
    dbContracts,
    stripeInvoices,
    stripeProducts,
    questionnaires,
    signingUrlMap,
    isLoading,
    isLoadingDbContracts,
    isLoadingStripeInvoices,
    isLoadingStripeProducts,
    isLoadingQuestionnaires,
    hasAttemptedLoadQuestionnaires,
    hasAttemptedLoadDbContracts,
    hasAttemptedLoadStripeInvoices,
    hasAttemptedLoadStripeProducts,
    error,
    dbContractsError,
    stripeError,
    stripeProductsError,
    questionnairesError,
    // Expose loading functions
    loadStripeInvoices,
    loadStripeProducts,
    loadQuestionnaires,
    loadFiles,
    loadDbContracts
  };
} 