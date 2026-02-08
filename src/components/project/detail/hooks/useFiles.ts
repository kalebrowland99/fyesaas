import { useState, useEffect } from 'react';
import { supabase } from '../../../../lib/supabase';
import { ProjectFile, DbContract, CopyStatus } from '../types';

export const useFiles = (projectId: string | undefined) => {
    const [projectFiles, setProjectFiles] = useState<ProjectFile[]>([]);
    const [isLoadingFiles, setIsLoadingFiles] = useState(false);
    const [fileError, setFileError] = useState<string | null>(null);
    const [copiedFileId, setCopiedFileId] = useState<string | null>(null);
    const [signingLinkCopyStatus, setSigningLinkCopyStatus] = useState<Record<string, CopyStatus>>({});
    const [signingUrlMap, setSigningUrlMap] = useState<Map<string, string>>(new Map());

    // Load Files/Contracts/Signatures
    useEffect(() => {
        if (projectId) {
            loadProjectFiles();
        } else {
            setProjectFiles([]);
            setSigningUrlMap(new Map()); // Clear map if no project ID
        }
    }, [projectId]);

    const loadProjectFiles = async () => {
        if (!projectId) return;
        setIsLoadingFiles(true);
        setFileError(null);
        setSigningUrlMap(new Map());
        const newPreviewUrlMap = new Map<string, string>();

        try {
            // Fetch contracts, ALL project files, and signatures concurrently
            const [contractsResponse, filesResponse, signaturesResponse] = await Promise.all([
                supabase.from('contracts').select('id, project_id, title, status, signatures, pdf_url, created_at').eq('project_id', projectId).order('created_at', { ascending: false }),
                supabase.from('project_files').select('*').eq('project_id', projectId), // Fetch ALL files, filter later
                supabase.from('contract_signatures').select('contract_id, signing_url, preview_pdf_url').eq('project_id', projectId)
            ]);

            // --- Process Signatures (populate both maps) --- 
            const { data: signaturesData, error: signaturesError } = signaturesResponse;
            const newSigningUrlMap = new Map<string, string>();
            if (signaturesError) {
                console.error("Error fetching contract signatures:", signaturesError);
            } else if (signaturesData) {
                signaturesData.forEach((sig: { contract_id: string, signing_url: string | null, preview_pdf_url: string | null }) => {
                    if (sig.contract_id) {
                        if (sig.signing_url) {
                            newSigningUrlMap.set(sig.contract_id, sig.signing_url);
                        }
                        if (sig.preview_pdf_url) {
                            newPreviewUrlMap.set(sig.contract_id, sig.preview_pdf_url);
                        }
                    }
                });
                console.log(`Processed ${newSigningUrlMap.size} signing links and ${newPreviewUrlMap.size} preview links.`);
            }
            setSigningUrlMap(newSigningUrlMap);
            // --- End Process Signatures --- 

            // --- Process Contracts (map to ProjectFile format, using preview URL as fallback) --- 
            const { data: dbContractsData, error: contractsError } = contractsResponse;
            if (contractsError) throw contractsError;
            let mappedContracts: ProjectFile[] = [];
            if (dbContractsData) {
                mappedContracts = dbContractsData.map((contract: DbContract) => ({
                    id: contract.id,
                    project_id: contract.project_id ?? projectId,
                    file_name: contract.title,
                    file_path: contract.pdf_url || newPreviewUrlMap.get(contract.id) || '',
                    file_type: 'application/pdf',
                    file_size: 0,
                    file_url: contract.pdf_url || newPreviewUrlMap.get(contract.id) || '',
                    file_category: 'contract',
                    created_at: contract.created_at,
                    signatureStatus: getSignatureStatus(contract)
                } as ProjectFile));
            }
            console.log(`Mapped ${mappedContracts.length} contracts.`);

            // --- Filter out duplicate contracts (keep 2/2 Signed over 1/2 Sent) ---
            // Instead of filtering by title, we'll use contract IDs to find true duplicates
            // We'll consider two contracts as duplicates only if one is the signed version of the other
            // First, let's keep ALL contracts
            let filteredContracts = [...mappedContracts];

            // Log what we have before filtering
            console.log('All contracts before filtering:',
                mappedContracts.map(c => ({
                    id: c.id,
                    title: c.file_name,
                    status: c.signatureStatus
                }))
            );

            // Sort by creation date (newest first)
            filteredContracts.sort((a, b) =>
                new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            );

            console.log(`Showing all ${filteredContracts.length} contracts, including unsigned ones.`);
            // --- End of filtering logic ---

            // --- Process ALL Project Files and then filter --- 
            const { data: allProjectFilesData, error: filesError } = filesResponse;
            if (filesError && filesError.code !== 'PGRST116') { throw filesError; }
            let mappedAllProjectFiles: ProjectFile[] = [];
            if (allProjectFilesData) {
                mappedAllProjectFiles = allProjectFilesData.map(file => ({
                    id: file.id,
                    project_id: file.project_id,
                    file_name: file.file_name,
                    file_path: file.file_path,
                    file_type: file.file_type || 'unknown',
                    file_size: file.file_size || 0,
                    file_url: file.file_url || '',
                    file_category: file.file_category || 'document',
                    created_at: file.created_at,
                    signatureStatus: undefined
                } as ProjectFile));
            }
            // Filter out any files accidentally marked as 'contract' from the project_files source
            const filteredProjectFiles = mappedAllProjectFiles.filter(file => file.file_category !== 'contract');
            console.log(`Mapped and filtered ${filteredProjectFiles.length} non-contract files from project_files.`);

            // --- Combine and Sort --- 
            const finalFiles = [...filteredContracts, ...filteredProjectFiles]; // Use filtered contracts here
            finalFiles.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            console.log(`Total files to display: ${finalFiles.length}`);

            setProjectFiles(finalFiles);
            // --- End Combine --- 

        } catch (err: any) {
            console.error("Error loading project data:", err);
            setFileError(err.message || 'Failed to load files');
        } finally {
            setIsLoadingFiles(false);
        }
    };

    // Copy file URL to clipboard
    const copyFileUrl = (fileUrl: string, fileId: string) => {
        navigator.clipboard.writeText(fileUrl).then(() => {
            // Set the copied file ID to show feedback
            setCopiedFileId(fileId);

            // Reset after 2 seconds
            setTimeout(() => {
                setCopiedFileId(null);
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy link:', err);
        });
    };

    // Function to fetch AND copy signing link
    const fetchAndCopySigningUrl = async (contractId: string) => {
        setSigningLinkCopyStatus(prev => ({ ...prev, [contractId]: 'copying' }));
        try {
            const { data, error } = await supabase
                .from('contract_signatures')
                .select('signing_url')
                .eq('contract_id', contractId)
                .maybeSingle(); // Use maybeSingle to handle cases where no signature exists yet

            if (error) throw new Error(`DB Error: ${error.message}`);
            if (!data?.signing_url) throw new Error('Signing link not found.');

            await navigator.clipboard.writeText(data.signing_url);
            setSigningLinkCopyStatus(prev => ({ ...prev, [contractId]: 'copied' }));

        } catch (err: any) {
            console.error('Failed to fetch or copy signing link:', err);
            setSigningLinkCopyStatus(prev => ({ ...prev, [contractId]: 'error' }));
        } finally {
            // Reset status after a delay
            setTimeout(() => {
                setSigningLinkCopyStatus(prev => ({ ...prev, [contractId]: 'idle' }));
            }, 2500); // Reset after 2.5 seconds
        }
    };

    // Helper function to determine signature status string
    const getSignatureStatus = (contract: DbContract): string => {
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

    return {
        projectFiles,
        isLoadingFiles,
        fileError,
        copiedFileId,
        signingLinkCopyStatus,
        signingUrlMap,
        loadProjectFiles,
        copyFileUrl,
        fetchAndCopySigningUrl
    };
}; 