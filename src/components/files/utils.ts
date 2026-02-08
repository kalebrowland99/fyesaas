// Utility functions extracted from FilesPage.tsx
import * as FileTypes from '../files/types'; // Import types
import { formatStripeDate } from '../../lib/stripe'; // Import needed functions

// Function to determine signature status string
export const getSignatureStatus = (contract: FileTypes.DbContract): string => {
    const providerSigned = !!contract.signatures?.provider?.signature_data;
    const clientSigned = !!contract.signatures?.client?.signature_data;
    
    if (contract.status === 'active' || contract.status === 'completed') {
        return providerSigned && clientSigned ? '2/2 Signed' : 'Processing';
    } else if (contract.status === 'awaiting_client_signature') {
        return providerSigned ? '1/2 Sent' : 'Error';
    } else if (contract.status === 'draft') {
        return 'Draft';
    } else if (contract.status === 'cancelled') {
        return 'Cancelled';
    }
    if (providerSigned && clientSigned) return '2/2 Signed';
    if (providerSigned) return '1/2 Sent';
    return 'Draft'; 
};

// Convert a Stripe invoice to our FileItem format
export const convertStripeInvoiceToFileItem = (invoice: any, statusOverride?: string): FileTypes.FileItem => {
    const invoiceDate = new Date(invoice.created * 1000);
    return {
      id: invoice.id,
      file_name: invoice.description || `Invoice #${invoice.id}`,
      file_size: 0, // Not applicable for Stripe invoices
      created_at: invoiceDate.toISOString(),
      sent: formatStripeDate(invoice.created * 1000), // Uses imported formatStripeDate
      status: statusOverride || invoice.status.toUpperCase(),
      clients: invoice.customer_name || invoice.customer || '—',
      project: '—',
      type: 'invoice',
      actions: 'View, Pay',
      amount: invoice.amount_due / 100, // Convert from cents
      currency: invoice.currency,
      stripe_url: `https://dashboard.stripe.com/invoices/${invoice.id}`,
      is_stripe_invoice: true
    } as FileTypes.FileItem;
};

// Helper function to guess category (complementary to mapCategoryToType)
export const guessCategoryFromName = (fileName: string): string => {
      const lowerName = fileName.toLowerCase();
      if (lowerName.includes('contract')) return 'contract';
      if (lowerName.includes('invoice')) return 'invoice';
      if (lowerName.includes('form') || lowerName.includes('questionnaire')) return 'questionnaire';
      if (lowerName.includes('service') || lowerName.includes('agreement')) return 'service';
      return 'document'; // Default category
};

// Helper function to guess file type from name
export const guessFileType = (fileName: string): string => {
    if (fileName.endsWith('.pdf')) return 'application/pdf';
    if (fileName.endsWith('.doc') || fileName.endsWith('.docx')) return 'application/msword';
    if (fileName.endsWith('.xls') || fileName.endsWith('.xlsx')) return 'application/vnd.ms-excel';
    if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg')) return 'image/jpeg';
    if (fileName.endsWith('.png')) return 'image/png';
    return 'application/octet-stream';
};

// Helper function to map file category to tab type
export const mapCategoryToType = (category?: string): FileTypes.FileItem['type'] => {
    if (!category) return undefined;
    if (category === 'invoice') return 'invoice';
    if (category === 'contract') return 'contract';
    if (category === 'questionnaire' || category === 'form') return 'questionnaire';
    if (category === 'service' || category === 'agreement') return 'service';
    return undefined; // Keep undefined for non-matching specific types
};

// Helper function to get actions by file type
export const getActionsByType = (type?: FileTypes.FileItem['type']): string => {
    switch (type) {
      case 'invoice': return 'Invoice, Pay';
      case 'contract': return 'Contract';
      case 'service': return 'Service';
      case 'questionnaire': return 'Form';
      default: return 'View';
    }
};

// Format file size
export const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// Helper function for sorting by created_at descending
export const sortByDateDesc = (a: FileTypes.FileItem, b: FileTypes.FileItem) => 
    new Date(b.created_at).getTime() - new Date(a.created_at).getTime(); 