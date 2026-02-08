import { DbContract } from "./types";

// Helper function to determine signature status string
export const getSignatureStatus = (contract: DbContract): string => {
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

// Format date to a readable string
export const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
};

// Format time (pass-through for now)
export const formatTime = (timeStr?: string) => {
    if (!timeStr) return '';
    return timeStr;
};

// Format file size for display
export const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}; 