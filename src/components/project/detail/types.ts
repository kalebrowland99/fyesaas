// Interface for project files - Add signature status
export interface ProjectFile {
    id: string;
    project_id: string;
    file_name: string;
    file_path: string;
    file_type: string;
    file_size: number;
    file_url: string;
    file_category: string;
    created_at: string;
    signatureStatus?: string; // Added for contracts
}

// Interface matching the contracts table structure 
export interface DbContract {
    id: string;
    project_id: string | null;
    title: string;
    status: string | null;
    signatures: any | null;
    pdf_url: string | null;
    created_at: string;
}

// Interface for contract signatures (needed fields)
export interface ContractSignatureInfo {
    contract_id: string;
    signing_url: string;
    // is_signed: boolean; // No longer needed for this map
}

// Type for tabs in the detail view
export type DetailTab = 'activity' | 'files' | 'payments' | 'notes' | 'details';

// Type for file copy status
export type CopyStatus = 'idle' | 'copying' | 'copied' | 'error'; 