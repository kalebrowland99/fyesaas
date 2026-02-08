import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  FileIcon,
  FileTextIcon,
  FileCheckIcon,
  ReceiptIcon,
  ClipboardListIcon,
  MoreVerticalIcon,
  PlusIcon,
  ExternalLinkIcon,
  TagIcon,
  LinkIcon,
  CopyIcon,
  ClipboardCheckIcon,
  DownloadIcon,
  EyeIcon,
  SettingsIcon,
  PencilIcon,
  Trash2Icon,
  MenuIcon,
  ChevronDownIcon
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { fetchStripeInvoices, formatCurrency, formatStripeDate } from '../../lib/stripe';
import FileTypeModal from '../FileTypeModal';
import InvoiceFormModal from '../InvoiceFormModal';
import ContractFormModal from '../ContractFormModal';
import { useNavigate } from 'react-router-dom';

// Import all types from the new file
import * as FileTypes from './types';

// Import utility functions
import {
  getSignatureStatus,
  convertStripeInvoiceToFileItem,
  guessCategoryFromName,
  guessFileType,
  mapCategoryToType,
  getActionsByType,
  formatFileSize,
  sortByDateDesc
} from './utils';

// Import the custom hook
import { useFilesData } from './hooks/useFilesData';

// Import the new UI component
import FileTabsSidebar from './components/FileTabsSidebar';

// Import the new table component
import FileTable from './components/FileTable';
// Import the rename modal
import RenameFileModal from './components/RenameFileModal';
import Spinner from '../common/Spinner'; // Added import
import ConfirmDeleteDialog from '../common/ConfirmDeleteDialog'; // Import ConfirmDeleteDialog

// Tab options - REMOVE 'all'
type TabOption = 'invoices' | 'contracts' | 'services' | 'questionnaires';

export function FilesPage() {
  const navigate = useNavigate();

  // --- UI State (Keep UI-specific state here) --- 
  // Set initial tab to a valid option, e.g., 'contracts'
  const [activeTab, setActiveTab] = useState<TabOption>('contracts');
  // Modal states
  const [showFileTypeModal, setShowFileTypeModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [fileToRename, setFileToRename] = useState<FileTypes.FileItem | null>(null);
  // State for ConfirmDeleteDialog
  const [showConfirmDeleteDialog, setShowConfirmDeleteDialog] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<FileTypes.FileItem | null>(null);
  // Copy feedback state
  const [signingLinkCopyStatus, setSigningLinkCopyStatus] = useState<Record<string, 'idle' | 'copied' | 'error'>>({});
  const [fileLinkCopyStatus, setFileLinkCopyStatus] = useState<Record<string, 'idle' | 'copied' | 'error'>>({});

  // Dropdown menu state - Updated for Portal
  const [activeDropdownId, setActiveDropdownId] = useState<string | null>(null);
  const [dropdownPosition, setDropdownPosition] = useState<{ top: number; left: number; width: number } | null>(null);
  const portalDropdownRef = useRef<HTMLDivElement | null>(null); // This ref will be for the portal content itself
  const dropdownTriggerRefs = useRef<Record<string, HTMLButtonElement | null>>({}); // For trigger elements (buttons)

  // --- Use the custom data hook --- 
  const {
    files,
    dbContracts,
    stripeInvoices,
    stripeProducts,
    questionnaires,
    signingUrlMap,
    isLoading,            // Base files loading
    isLoadingDbContracts,
    isLoadingStripeInvoices,
    isLoadingStripeProducts,
    isLoadingQuestionnaires,
    hasAttemptedLoadQuestionnaires,
    hasAttemptedLoadDbContracts,
    hasAttemptedLoadStripeInvoices,
    hasAttemptedLoadStripeProducts,
    error,                // Base files error
    dbContractsError,
    stripeError,
    stripeProductsError,
    questionnairesError,
    // Get loader functions from hook
    loadStripeInvoices,
    loadStripeProducts,
    loadQuestionnaires,
    loadDbContracts,
    loadFiles // If needed for refresh, otherwise initial load is in hook
  } = useFilesData();

  // Add state for mobile view
  const [isMobileView, setIsMobileView] = useState(window.innerWidth < 768);
  const [showMobileSidebar, setShowMobileSidebar] = useState(false);

  // Effect to handle return from Stripe service creation
  useEffect(() => {
    const handleReturnFromStripe = () => {
      const returnToPath = localStorage.getItem('stripe_after_create_service_return_to');
      if (returnToPath) {
        console.log('[FilesPage] Detected returnFromStripe path:', returnToPath);
        // Remove the item immediately after reading it
        localStorage.removeItem('stripe_after_create_service_return_to');

        if (returnToPath.includes('tab=services')) {
          console.log('[FilesPage] Ensuring services tab is active and products are refreshed.');
          if (activeTab !== 'services') {
            setActiveTab('services'); // This will trigger the other effect to load products
          } else {
            // If already on services tab, the other effect might not run if its conditions
            // (e.g., hasAttemptedLoadStripeProducts) prevent it. So, explicitly reload.
            console.log('[FilesPage] Already on services tab, explicitly calling loadStripeProducts.');
            loadStripeProducts();
          }
        }
      }
    };

    handleReturnFromStripe(); // Check on initial load

    window.addEventListener('focus', handleReturnFromStripe);
    return () => {
      window.removeEventListener('focus', handleReturnFromStripe);
    };
  }, [activeTab, setActiveTab, loadStripeProducts]); // Dependencies updated

  // Fetch specific data when tabs change (Use functions from hook)
  useEffect(() => {
    // Check if data is already loaded or is loading to prevent unnecessary calls
    // Also check if load attempt has been made to prevent loops on empty results
    if (activeTab === 'invoices' && !hasAttemptedLoadStripeInvoices && !isLoadingStripeInvoices) {
      loadStripeInvoices();
    } else if (activeTab === 'services' && !hasAttemptedLoadStripeProducts && !isLoadingStripeProducts) {
      loadStripeProducts();
    } else if (activeTab === 'questionnaires' && !hasAttemptedLoadQuestionnaires && !isLoadingQuestionnaires) {
      loadQuestionnaires();
    } else if (activeTab === 'contracts' && !hasAttemptedLoadDbContracts && !isLoadingDbContracts) {
      loadDbContracts();
    }
    // No need to handle 'all' explicitly here if initial load covers base cases
    // and tab changes handle the rest.
  }, [activeTab,
    // Include hook state and functions in dependency array
    isLoadingStripeInvoices, loadStripeInvoices, hasAttemptedLoadStripeInvoices,
    isLoadingStripeProducts, loadStripeProducts, hasAttemptedLoadStripeProducts,
    isLoadingQuestionnaires, loadQuestionnaires, hasAttemptedLoadQuestionnaires,
    isLoadingDbContracts, loadDbContracts, hasAttemptedLoadDbContracts
  ]);

  // Click outside handler to close menu - REVISED FOR PORTAL
  useEffect(() => {
    const updateDropdownPos = () => {
      if (activeDropdownId && dropdownTriggerRefs.current[activeDropdownId]) {
        const triggerElement = dropdownTriggerRefs.current[activeDropdownId];
        if (triggerElement) {
          const rect = triggerElement.getBoundingClientRect();
          const dropdownMenuActualWidth = 192; // Tailwind w-48 = 12rem = 192px
          setDropdownPosition({
            top: rect.bottom,
            left: rect.right - dropdownMenuActualWidth,
            width: rect.width, // This is the trigger's width, kept for potential future use
          });
        }
      }
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (
        portalDropdownRef.current &&
        !portalDropdownRef.current.contains(event.target as Node) &&
        activeDropdownId &&
        dropdownTriggerRefs.current[activeDropdownId] &&
        !dropdownTriggerRefs.current[activeDropdownId]!.contains(event.target as Node)
      ) {
        setActiveDropdownId(null);
        setDropdownPosition(null);
      }
    };

    if (activeDropdownId && dropdownPosition) {
      document.addEventListener("mousedown", handleClickOutside);
      window.addEventListener('scroll', updateDropdownPos, true);
      updateDropdownPos(); // Initial position check
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener('scroll', updateDropdownPos, true);
    };
  }, [activeDropdownId, dropdownPosition]);

  // Handle file type selection
  const handleFileTypeSelect = (type: Extract<FileTypes.FileItem['type'], 'invoice' | 'contract' | 'service' | 'questionnaire'>) => {
    setShowFileTypeModal(false);

    switch (type) {
      case 'invoice':
        setShowInvoiceModal(true);
        break;
      case 'contract':
        setShowContractModal(true);
        break;
      case 'service':
        // Store the desired return path before opening Stripe
        localStorage.setItem('stripe_after_create_service_return_to', '/files?tab=services');
        // Navigate to Stripe dashboard to create a new service/product
        window.open('https://dashboard.stripe.com/products/create', '_blank');
        break;
      case 'questionnaire':
        // Navigate to questionnaire form builder
        const timestamp = Date.now();
        navigate(`/questionnaire-form-builder?new=${timestamp}`);
        break;
    }
  };

  // Determine overall loading state (needed for useMemo dependency)
  const isAllLoading = isLoading || isLoadingDbContracts || isLoadingStripeInvoices || isLoadingStripeProducts || isLoadingQuestionnaires;

  // Calculate displayed files using useMemo
  const displayedFiles = useMemo(() => {
    // Remove the check for 'all' tab loading, as the tab is gone
    /*
    if (activeTab === 'all' && isAllLoading) {
      return []; 
    }
    */

    // Combine all available data sources (still needed for individual tabs potentially)
    const combined = [
      ...files,
      ...stripeInvoices,
      ...stripeProducts,
      ...questionnaires,
      ...dbContracts
    ];

    // Deduplicate based on ID 
    const uniqueFiles = Array.from(new Map(combined.map(item => [item.id, item])).values());

    // Filter and sort based on the active tab
    switch (activeTab) {
      case 'invoices':
        return [...stripeInvoices].sort(sortByDateDesc);
      case 'contracts':
        return dbContracts;
      case 'services':
        return [...stripeProducts].sort(sortByDateDesc);
      case 'questionnaires':
        return questionnaires;
      // Remove 'all' case and default to returning empty or first tab maybe?
      // Defaulting to empty array for safety if somehow an invalid tab state occurs
      default:
        // This should not be reached with the updated TabOption type
        console.warn("Reached default case in displayedFiles useMemo");
        return [];
    }
    // Update dependencies - remove isAllLoading? Keep for now as underlying data still loads
  }, [activeTab, isAllLoading, files, stripeInvoices, stripeProducts, questionnaires, dbContracts]);

  // Determine whether to show loading state indicator for the current tab
  const isTabLoading = () => {
    // Only consider the loading state specific to the active tab
    switch (activeTab) {
      case 'invoices':
        return isLoadingStripeInvoices;
      case 'services':
        return isLoadingStripeProducts;
      case 'questionnaires':
        return isLoadingQuestionnaires;
      case 'contracts':
        // Contracts might depend on the base isLoading OR its specific loading flag,
        // depending on how useFilesData fetches them. Assuming it uses isLoadingDbContracts primarily.
        return isLoadingDbContracts;
      default:
        // This case should not be reached with the current TabOption type
        // Return false as a safe default
        return false;
    }
  };

  // Get error for current tab
  const getTabError = () => {
    if (error) return error;
    if (activeTab === 'invoices' && stripeError) return stripeError;
    if (activeTab === 'services' && stripeProductsError) return stripeProductsError;
    if (activeTab === 'questionnaires' && questionnairesError) return questionnairesError;
    if (activeTab === 'contracts' && dbContractsError) return dbContractsError;
    return null;
  };

  // --- Empty State Configuration ---
  const emptyStateConfig = useMemo(() => {
    const commonProps = {
      // Default icon, can be overridden
      icon: <FileIcon className="w-12 h-12" />,
    };
    switch (activeTab) {
      case 'invoices':
        return {
          ...commonProps,
          icon: <ReceiptIcon className="w-12 h-12" />,
          description: "No invoices found. You can create new invoices which will appear here.",
          buttonText: "Create Invoice",
          onButtonClick: () => handleFileTypeSelect('invoice'),
        };
      case 'contracts':
        return {
          ...commonProps,
          icon: <FileTextIcon className="w-12 h-12" />,
          description: "No contracts found. Start by creating your first contract.",
          buttonText: "Create Contract",
          onButtonClick: () => handleFileTypeSelect('contract'),
        };
      case 'services':
        return {
          ...commonProps,
          icon: <TagIcon className="w-12 h-12" />,
          description: "No services (Stripe products) found. Services you create in Stripe will appear here.",
          buttonText: "Create Service in Stripe",
          onButtonClick: () => handleFileTypeSelect('service'), // This opens Stripe dashboard
        };
      case 'questionnaires':
        return {
          ...commonProps,
          icon: <ClipboardListIcon className="w-12 h-12" />,
          description: "No questionnaires found. Create your first questionnaire form.",
          buttonText: "Create Questionnaire",
          onButtonClick: () => handleFileTypeSelect('questionnaire'),
        };
      default:
        // Fallback, though should not be reached with TabOption type
        return {
          ...commonProps,
          description: "No items found.",
          buttonText: undefined,
          onButtonClick: undefined,
        };
    }
  }, [activeTab, handleFileTypeSelect]); // Add handleFileTypeSelect to dependencies

  // Copy function (Remains unchanged for now, uses local state)
  const copyUrlToClipboard = useCallback((url: string | undefined, id: string, type: 'file' | 'signing') => {
    if (!url) {
      console.error(`No URL provided for ${type} link, ID: ${id}`);
      if (type === 'signing') setSigningLinkCopyStatus(prev => ({ ...prev, [id]: 'error' }));
      else setFileLinkCopyStatus(prev => ({ ...prev, [id]: 'error' }));
      setTimeout(() => {
        if (type === 'signing') setSigningLinkCopyStatus(prev => ({ ...prev, [id]: 'idle' }));
        else setFileLinkCopyStatus(prev => ({ ...prev, [id]: 'idle' }));
      }, 2500);
      return;
    }

    navigator.clipboard.writeText(url).then(() => {
      if (type === 'signing') setSigningLinkCopyStatus(prev => ({ ...prev, [id]: 'copied' }));
      else setFileLinkCopyStatus(prev => ({ ...prev, [id]: 'copied' }));
      setTimeout(() => {
        if (type === 'signing') setSigningLinkCopyStatus(prev => ({ ...prev, [id]: 'idle' }));
        else setFileLinkCopyStatus(prev => ({ ...prev, [id]: 'idle' }));
      }, 2500);
    }).catch(err => {
      console.error(`Failed to copy ${type} link:`, err);
      if (type === 'signing') setSigningLinkCopyStatus(prev => ({ ...prev, [id]: 'error' }));
      else setFileLinkCopyStatus(prev => ({ ...prev, [id]: 'error' }));
      setTimeout(() => {
        if (type === 'signing') setSigningLinkCopyStatus(prev => ({ ...prev, [id]: 'idle' }));
        else setFileLinkCopyStatus(prev => ({ ...prev, [id]: 'idle' }));
      }, 2500);
    });
  }, []); // No external dependencies needed if only setting local state

  // --- Combined Action Handler --- 
  // Combines previous individual handlers into one
  const handleAction = useCallback((action: string, fileId: string) => {
    console.log(`Action '${action}' selected for item ID:`, fileId);
    setActiveDropdownId(null); // Close menu after action

    // Find the item (optional, might be needed for some actions)
    const item = displayedFiles.find(f => f.id === fileId);
    if (!item) {
      console.error("Item not found for action:", fileId);
      return;
    }

    switch (action) {
      case 'Preview':
        // Use stripe_url for Stripe items, otherwise use file_url
        let previewUrl: string | undefined | null = undefined;
        if (item.is_stripe_invoice || item.is_stripe_product) {
          previewUrl = item.stripe_url;
        } else {
          previewUrl = item.file_url;
        }

        if (previewUrl) {
          window.open(previewUrl, '_blank');
        } else {
          console.warn(`No preview URL available for item ID: ${item.id}, Type: ${item.type || 'N/A'}`);
          // Optionally, display a message to the user that preview is not available
          // e.g., using a toast notification library
        }
        break;
      case 'Rename':
        console.log("Rename action triggered for:", fileId); // Log trigger
        const fileItemToRename = displayedFiles.find(f => f.id === fileId);
        if (fileItemToRename) {
          console.log("Found file to rename:", fileItemToRename);
          setFileToRename(fileItemToRename);
          setShowRenameModal(true);
        } else {
          console.error("Could not find file item in displayedFiles array to rename with ID:", fileId);
        }
        break;
      case 'Delete':
        // Open the confirm delete dialog instead of native confirm
        const itemForDialog = displayedFiles.find(f => f.id === fileId);
        if (itemForDialog) {
          setItemToDelete(itemForDialog);
          setShowConfirmDeleteDialog(true);
        } else {
          console.error("Could not find item to delete:", fileId);
          alert("Could not find the item to delete.");
        }
        break;
      default:
        console.warn("Unknown action:", action);
    }
  }, [displayedFiles]); // Depend on displayedFiles if item lookup is needed

  // --- Menu Toggle Handler --- 
  const handleToggleMenu = useCallback((fileId: string) => {
    const triggerElement = dropdownTriggerRefs.current[fileId];
    if (activeDropdownId === fileId) {
      setActiveDropdownId(null);
      setDropdownPosition(null);
    } else {
      setActiveDropdownId(fileId);
      if (triggerElement) {
        const rect = triggerElement.getBoundingClientRect();
        const isMobile = window.innerWidth < 768;
        
        // Common values
        const dropdownWidth = 192; // w-48 = 12rem = 192px
        const safetyMargin = 16; // Consistent with FileActionsMenu
        const scrollY = window.scrollY;
        
        // Start with centered positioning
        let leftPosition = rect.left + (rect.width / 2) - (dropdownWidth / 2);
        
        // Adjust for screen edges
        if (leftPosition < safetyMargin) {
          leftPosition = safetyMargin; // Keep from left edge
        } else if (leftPosition + dropdownWidth > window.innerWidth - safetyMargin) {
          leftPosition = window.innerWidth - dropdownWidth - safetyMargin; // Keep from right edge
        }
        
        // Set a consistent top position with slight offset from trigger
        const topPosition = rect.bottom + scrollY + 5; // 5px offset from trigger
        
        setDropdownPosition({
          top: topPosition,
          left: leftPosition,
          width: dropdownWidth, // Store actual dropdown width, not trigger width
        });
      } else {
        setDropdownPosition(null); // Fallback
      }
    }
  }, [activeDropdownId]); // Added activeDropdownId to dependencies

  // --- Rename Save Handler --- 
  const handleRenameSave = async (newName: string) => {
    if (!fileToRename) {
      throw new Error("No file selected for renaming.");
    }

    console.log(`Attempting to rename file ID: ${fileToRename.id} to "${newName}"`);

    let tableName = '';
    let columnName = '';
    let needsRefetch: (() => void) | null = null;

    // Determine table, column, and refetch function based on file type
    if (fileToRename.type === 'contract') {
      tableName = 'contracts';
      columnName = 'title';
      needsRefetch = loadDbContracts;
    } else if (fileToRename.is_questionnaire_form) {
      tableName = 'forms';
      columnName = 'name';
      needsRefetch = loadQuestionnaires;
    } else if (fileToRename.is_stripe_invoice) {
      // Handle Stripe Invoice - Cannot rename via API
      console.warn("Renaming Stripe Invoices via API is not supported. Rename skipped.");
      setShowRenameModal(false);
      setFileToRename(null);
      return; // Exit early
    } else if (fileToRename.is_stripe_product) {
      // Handle Stripe Product - Requires Backend Call
      console.log(`Initiating rename for Stripe Product ID: ${fileToRename.id} to "${newName}" via backend.`);
      try {
        // Get current user ID
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          console.error("Error getting user:", userError);
          throw new Error("Could not identify current user to perform rename.");
        }

        console.log(`Calling backend function with userId: ${user.id}, productId: ${fileToRename.id}, newName: ${newName}`);

        // Pass userId along with productId and newName
        const { data: fnData, error: fnError } = await supabase.functions.invoke('update-stripe-product-name', {
          body: {
            productId: fileToRename.id,
            newName: newName,
            userId: user.id // Add user ID here
          }
        });

        if (fnError) {
          throw fnError; // Re-throw backend error
        }

        // Assuming backend returns success if no error
        console.log("Stripe Product rename successful via backend:", fnData);
        needsRefetch = loadStripeProducts; // Set refetch function for Stripe products

      } catch (backendError) {
        console.error("Error calling backend function to rename Stripe Product:", backendError);
        throw new Error(`Failed to rename service: ${backendError instanceof Error ? backendError.message : 'Backend error'}`);
      }
      // If backend call successful and needsRefetch is set, refetch and exit
      if (needsRefetch) {
        console.log("Refetching Stripe products after successful backend rename...");
        needsRefetch();
        return; // Exit the function here, no Supabase update needed
      } else {
        // This case should not happen if backend call succeeded, but include for safety
        throw new Error("Backend rename reported success but refetch function not set.");
      }
    } else {
      // Assume remaining types (document, non-stripe invoice, other, etc.) are project_files
      // Check the type property just in case for logging, but assume project_files
      console.log(`File type identified as potentially project_files: ${fileToRename.type}`);
      tableName = 'project_files';
      columnName = 'file_name';
      needsRefetch = loadFiles; // Generic refetch
    }

    // Ensure we determined a table and column before proceeding
    if (!tableName || !columnName) {
      console.error("Failed to determine table/column for renaming:", fileToRename);
      throw new Error("Could not determine how to rename this file type.");
    }

    // Perform the Supabase update
    console.log(`Updating ${tableName}.${columnName} for ID ${fileToRename.id}`);
    const { error } = await supabase
      .from(tableName)
      .update({ [columnName]: newName })
      .eq('id', fileToRename.id);

    if (error) {
      console.error(`Error renaming in Supabase (${tableName}):`, error);
      throw new Error(`Failed to rename ${fileToRename.type || 'file'}: ${error.message}`);
    }
    console.log(`Successfully renamed in Supabase (${tableName})`);

    // Refetch the relevant data to update the UI
    if (needsRefetch) {
      console.log("Refetching data after rename...");
      needsRefetch();
    }

    // Modal is closed automatically by RenameFileModal on successful save
    // Resetting state is handled by modal's onClose
  };

  // --- Perform Delete Action --- 
  const performDelete = useCallback(async (itemToDelete: FileTypes.FileItem) => {
    if (!itemToDelete) return;

    // --- Determine Delete Type / Action Synchronously ---
    let tableName: string | null = null;
    let isStripeRedirect = false;
    let redirectUrl: string | null | undefined = null;
    let refetchFn: (() => void) | null = null;
    let itemTypeDescription: string = 'item';

    if (itemToDelete.type === 'contract') {
      tableName = 'contracts';
      refetchFn = loadDbContracts;
      itemTypeDescription = 'contract';
    } else if (itemToDelete.is_questionnaire_form) {
      tableName = 'forms';
      refetchFn = loadQuestionnaires;
      itemTypeDescription = 'questionnaire';
    } else if (itemToDelete.is_stripe_product) {
      isStripeRedirect = true;
      redirectUrl = itemToDelete.stripe_url;
      itemTypeDescription = 'service';
    } else if (itemToDelete.is_stripe_invoice) {
      isStripeRedirect = true;
      redirectUrl = itemToDelete.stripe_url;
      itemTypeDescription = 'invoice';
    } else {
      console.log(`File type defaulting to project_files for delete: ${itemToDelete.type}`);
      tableName = 'project_files';
      refetchFn = loadFiles;
      itemTypeDescription = 'file';
    }

    // --- Perform Action Asynchronously (if needed) or Redirect ---
    if (isStripeRedirect) {
      if (redirectUrl) {
        console.log(`Redirecting user to Stripe dashboard for ${itemTypeDescription}: ${redirectUrl}`);
        window.open(redirectUrl, '_blank');
      } else {
        console.error(`Missing stripe_url for Stripe ${itemTypeDescription} ID: ${itemToDelete.id}`);
        alert(`Could not find the Stripe dashboard link for this ${itemTypeDescription}.`);
      }
      return; // Exit after redirecting
    }

    // Perform Supabase delete for non-Stripe items
    console.log(`Attempting to delete ${itemTypeDescription} with ID: ${itemToDelete.id} from table: ${tableName}`);
    try {
      if (tableName) {
        const { error: deleteError } = await supabase
          .from(tableName)
          .delete()
          .eq('id', itemToDelete.id);
        if (deleteError) {
          console.error(`Error deleting ${itemTypeDescription} from ${tableName}:`, deleteError);
          throw new Error(`Failed to delete ${itemTypeDescription}: ${deleteError.message}`);
        }
        console.log(`Successfully deleted ${itemTypeDescription} ID: ${itemToDelete.id} from ${tableName}`);
      } else {
        throw new Error("Delete configuration error.");
      }
      if (refetchFn) {
        console.log(`Refetching data after deleting ${itemTypeDescription}...`);
        refetchFn();
      }
    } catch (error) {
      console.error(`Delete operation failed for ${itemTypeDescription} ID: ${itemToDelete.id}`, error);
      alert(`Failed to delete ${itemTypeDescription}. ${error instanceof Error ? error.message : 'Please try again.'}`);
    }
  }, [loadDbContracts, loadQuestionnaires, loadFiles]); // Dependencies for performDelete

  // Effect to handle resize and set mobile view state
  useEffect(() => {
    const handleResize = () => {
      setIsMobileView(window.innerWidth < 768);
      if (window.innerWidth >= 768) {
        setShowMobileSidebar(false); // Hide mobile sidebar when switching to desktop
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Effect to handle repositioning of mobile dropdown when window size changes
  useEffect(() => {
    // Only add listeners if the dropdown is open
    if (!showMobileSidebar) return;

    // Force re-render of dropdown when window is resized or scrolled
    const handleRepositionDropdown = () => {
      // Using a simple state toggle to force re-render
      setShowMobileSidebar(false);
      // Small delay before showing again to ensure DOM updates
      setTimeout(() => setShowMobileSidebar(true), 10);
    };

    window.addEventListener('resize', handleRepositionDropdown);
    window.addEventListener('scroll', handleRepositionDropdown, true);

    return () => {
      window.removeEventListener('resize', handleRepositionDropdown);
      window.removeEventListener('scroll', handleRepositionDropdown, true);
    };
  }, [showMobileSidebar]);

  return (
    <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-8">
      <div className="flex flex-col h-full">
        {/* Header - Made responsive */}
        <div className="flex flex-col sm:flex-row px-2 sm:px-6 py-4 justify-between items-start sm:items-center space-y-4 sm:space-y-0">
          <div className="flex items-center justify-between w-full sm:w-auto">
            <h1 className="text-xl sm:text-2xl font-bold">Files</h1>
            
            {/* Mobile tab selector dropdown */}
            {isMobileView && (
              <div className="relative ml-4">
                <button
                  onClick={() => setShowMobileSidebar(!showMobileSidebar)}
                  className="flex items-center px-3 py-2 bg-gray-100 rounded-md text-gray-700"
                >
                  {TABS.find(tab => tab.id === activeTab)?.name || 'Contracts'}
                  <ChevronDownIcon className="h-4 w-4 ml-2" />
                </button>

                {showMobileSidebar && (
                  <div 
                    className="fixed mt-1 w-48 bg-white rounded-md shadow-lg z-50 border border-gray-200"
                    style={{
                      top: (() => {
                        // Get the button element's position
                        const buttonElement = document.querySelector('.relative.ml-4 button');
                        if (!buttonElement) return '60px'; // Fallback position
                        
                        const rect = buttonElement.getBoundingClientRect();
                        // Position right below the button with a small gap
                        return `${rect.bottom + 4}px`;
                      })(),
                      left: (() => {
                        // Get the button element's position
                        const buttonElement = document.querySelector('.relative.ml-4 button');
                        if (!buttonElement) return '16px'; // Fallback position
                        
                        const rect = buttonElement.getBoundingClientRect();
                        const dropdownWidth = 192; // 12rem = 192px (w-48)
                        const screenWidth = window.innerWidth;
                        
                        // Default to centering under the button
                        let leftPos = rect.left + (rect.width / 2) - (dropdownWidth / 2);
                        
                        // Make sure it doesn't go off screen
                        const safetyMargin = 16;
                        if (leftPos < safetyMargin) {
                          leftPos = safetyMargin;
                        } else if (leftPos + dropdownWidth > screenWidth - safetyMargin) {
                          leftPos = screenWidth - dropdownWidth - safetyMargin;
                        }
                        
                        return `${leftPos}px`;
                      })()
                    }}
                  >
                    <ul className="py-1">
                      {TABS.map((tab) => (
                        <li
                          key={tab.id}
                          className={`flex items-center px-4 py-2 cursor-pointer ${activeTab === tab.id ? 'bg-gray-100 font-medium' : ''}`}
                          onClick={() => {
                            setActiveTab(tab.id as TabOption);
                            setShowMobileSidebar(false);
                          }}
                        >
                          <tab.icon className="h-5 w-5 mr-3 text-gray-600" />
                          <span>{tab.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
          
          <button
            className="bg-black text-white px-4 py-2 rounded flex items-center w-full sm:w-auto justify-center"
            onClick={() => setShowFileTypeModal(true)}
          >
            <PlusIcon className="h-4 w-4 mr-1" />
            CREATE FILE
          </button>
        </div>

        <div className={`flex flex-1 ${isMobileView ? 'flex-col' : 'flex-row'}`}>
          {/* Only show sidebar on desktop */}
          {!isMobileView && (
            <FileTabsSidebar
              activeTab={activeTab}
              onTabChange={setActiveTab}
            />
          )}

          {/* Main content area */}
          <div className="flex-1 bg-gray-50 overflow-y-auto">
            {/* Files count */}
            <div className="px-4 sm:px-6 py-4 text-sm text-gray-500 sticky top-0 bg-gray-50 z-10 flex items-center">
              {isTabLoading() && !error ?
                <Spinner size="h-5 w-5" />
                : `${displayedFiles.length} ${activeTab}`}
            </div>

            {/* Render FileTable component */}
            <div className="px-4 sm:px-6 pb-6">
              <FileTable
                files={displayedFiles}
                activeTab={activeTab}
                isLoading={isTabLoading()}
                error={getTabError()}
                signingUrlMap={signingUrlMap}
                fileLinkCopyStatus={fileLinkCopyStatus}
                signingLinkCopyStatus={signingLinkCopyStatus}
                activeDropdownId={activeDropdownId}
                dropdownPosition={dropdownPosition}
                portalDropdownRef={portalDropdownRef}
                dropdownTriggerRefs={dropdownTriggerRefs}
                emptyStateConfig={emptyStateConfig}
                onCopyUrl={copyUrlToClipboard}
                onToggleMenu={handleToggleMenu}
                onAction={handleAction}
                isMobileView={isMobileView}
              />

              {/* Error display moved to FileTable, but keep tab-specific errors below table if desired */}
              {/* (Alternatively, remove these individual error displays) */}
              {activeTab === 'invoices' && stripeError && !getTabError() && ( // Show only if not already shown in table
                <div className="mt-4 p-3 bg-yellow-50 text-yellow-700 rounded-md text-sm">
                  Stripe Invoices Error: {stripeError}
                </div>
              )}
              {activeTab === 'services' && stripeProductsError && !getTabError() && (
                <div className="mt-4 p-3 bg-yellow-50 text-yellow-700 rounded-md text-sm">
                  Stripe Products Error: {stripeProductsError}
                </div>
              )}
              {activeTab === 'questionnaires' && questionnairesError && !getTabError() && (
                <div className="mt-4 p-3 bg-yellow-50 text-yellow-700 rounded-md text-sm">
                  Questionnaires Error: {questionnairesError}
                </div>
              )}
              {activeTab === 'contracts' && dbContractsError && !getTabError() && (
                <div className="mt-4 p-3 bg-yellow-50 text-yellow-700 rounded-md text-sm">
                  Contracts Error: {dbContractsError}
                </div>
              )}
              {error && !getTabError() && ( // Show base error if not already shown
                <div className="mt-4 p-3 bg-yellow-50 text-yellow-700 rounded-md text-sm">
                  Files Error: {error}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* File Type Selection Modal */}
      <FileTypeModal
        isOpen={showFileTypeModal}
        onClose={() => setShowFileTypeModal(false)}
        onSelect={handleFileTypeSelect}
      />

      {/* Invoice Form Modal */}
      {showInvoiceModal && (
        <InvoiceFormModal
          isOpen={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
        />
      )}

      {/* Contract Form Modal */}
      {showContractModal && (
        <ContractFormModal
          isOpen={showContractModal}
          onClose={() => setShowContractModal(false)}
        />
      )}

      {/* Rename File Modal */}
      <RenameFileModal
        isOpen={showRenameModal}
        onClose={() => {
          setShowRenameModal(false);
          setFileToRename(null); // Clear the file when closing
        }}
        onSave={handleRenameSave}
        file={fileToRename}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDeleteDialog
        isOpen={showConfirmDeleteDialog}
        onClose={() => {
          setShowConfirmDeleteDialog(false);
          setItemToDelete(null); // Clear the item on close as well
        }}
        onConfirm={async () => {
          if (itemToDelete) {
            await performDelete(itemToDelete); // Call the actual delete logic
          }
          setShowConfirmDeleteDialog(false);
          setItemToDelete(null); // Clear the item after handling
        }}
        itemName={itemToDelete?.file_name || itemToDelete?.description || 'this item'} // Pass itemName (string), with fallback
      />

    </div>
  );
}

// Define TABS at the component level for use in the mobile dropdown
const TABS: { id: TabOption; name: string; icon: React.ElementType }[] = [
  { id: 'contracts', name: 'Contracts', icon: FileTextIcon }, 
  { id: 'invoices', name: 'Invoices', icon: ReceiptIcon },
  { id: 'services', name: 'Services', icon: TagIcon }, 
  { id: 'questionnaires', name: 'Questionnaires', icon: ClipboardListIcon },
];

export default FilesPage; 