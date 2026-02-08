import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Project } from '../types/project';
import { supabase } from '../lib/supabase';
import { 
  PDFViewer, 
  Document, 
  Page, 
  Text, 
  View, 
  StyleSheet,
  pdf,
  Image
} from '@react-pdf/renderer';
import SignatureCanvas from 'react-signature-canvas';
// import { 
//   IconArrowLeft, 
//   IconDownload, 
//   IconPrinter,
//   IconEraser,
//   IconWriting,
//   IconPencil,
//   IconDeviceFloppy
// } from '@tabler/icons-react';

import {
  ArrowLeft,
  Download,
  Printer,
  Eraser,
  PenLine,
  Pencil,
  Save,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Spinner from './common/Spinner';

// Create styles for PDF
const styles = StyleSheet.create({
  page: {
    flexDirection: 'column',
    padding: 40,
    fontFamily: 'Helvetica',
  },
  header: {
    fontSize: 20,
    marginBottom: 20,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  section: {
    margin: 10,
    padding: 10,
  },
  projectDetails: {
    marginBottom: 20,
  },
  field: {
    marginBottom: 10,
  },
  label: {
    fontWeight: 'bold',
    fontSize: 12,
  },
  value: {
    fontSize: 12,
    marginTop: 5,
  },
  signatureSection: {
    marginTop: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  signatureBox: {
    marginTop: 10,
    marginBottom: 10,
    width: '45%',
  },
  signatureLine: {
    borderBottomWidth: 1,
    borderBottomColor: '#000',
    marginTop: 70,
    marginBottom: 10,
  },
  signatureName: {
    fontSize: 10,
    textAlign: 'center',
  },
  dateText: {
    fontSize: 10,
    marginTop: 5,
    textAlign: 'center',
  },
  contractText: {
    fontSize: 12,
    lineHeight: 1.5,
    marginBottom: 20,
  },
});

// Document component for PDF generation
const createContractDocument = (project: Project, clientNames: string[], clientSignatures: { [key: string]: string }, ownerSignature: string, currentUser: any, terms: any) => (
  <Document>
    <Page size="A4" style={styles.page}>
      <Text style={styles.header}>Service Agreement</Text>
      
      <View style={styles.projectDetails}>
        <View style={styles.field}>
          <Text style={styles.label}>Project:</Text>
          <Text style={styles.value}>{project.project_name}</Text>
        </View>
        
        <View style={styles.field}>
          <Text style={styles.label}>Project Type:</Text>
          <Text style={styles.value}>{project.project_type}</Text>
        </View>
        
        <View style={styles.field}>
          <Text style={styles.label}>Date:</Text>
          <Text style={styles.value}>
            {new Date(project.start_date).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </Text>
        </View>
        
        {project.timezone && (
          <View style={styles.field}>
            <Text style={styles.label}>Time Zone:</Text>
            <Text style={styles.value}>{project.timezone}</Text>
          </View>
        )}
      </View>
      
      <Text style={styles.contractText}>
        This Service Agreement ("Agreement") is entered into as of the date of signature below, by and between:
      </Text>
      
      <Text style={styles.contractText}>
        Service Provider: {currentUser?.email || 'Service Provider'} ("Provider")
      </Text>
      
      <Text style={styles.contractText}>
        Client: {clientNames.join(', ')} ("Client")
      </Text>
      
      <Text style={styles.contractText}>
        1. SERVICES: {terms.services}
      </Text>
      
      <Text style={styles.contractText}>
        2. PAYMENT: {terms.payment}
      </Text>
      
      <Text style={styles.contractText}>
        3. INTELLECTUAL PROPERTY: {terms.intellectualProperty}
      </Text>
      
      <Text style={styles.contractText}>
        4. CANCELLATION: {terms.cancellation}
      </Text>
      
      <View style={styles.signatureSection}>
        {/* Client signatures */}
        {clientNames.map((clientName, index) => (
          <View key={index} style={styles.signatureBox}>
            <Text style={styles.label}>Client Signature:</Text>
            {clientSignatures[clientName] ? (
              <Image src={clientSignatures[clientName]} style={{ width: '100%', height: 50, objectFit: 'contain' }} />
            ) : (
              <View style={styles.signatureLine} />
            )}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5 }}>
              <Text style={[styles.signatureName, { textAlign: 'left', flex: 1 }]}>{clientName}</Text>
              <Text style={[styles.dateText, { textAlign: 'right', flex: 1 }]}>Date: {new Date().toLocaleDateString()}</Text>
            </View>
          </View>
        ))}
        
        {/* Service Provider signature */}
        <View style={styles.signatureBox}>
          <Text style={styles.label}>Service Provider Signature:</Text>
          {ownerSignature ? (
            <Image src={ownerSignature} style={{ width: '100%', height: 50, objectFit: 'contain' }} />
          ) : (
            <View style={styles.signatureLine} />
          )}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5 }}>
            <Text style={[styles.signatureName, { textAlign: 'left', flex: 1 }]}>{currentUser?.email || 'Service Provider'}</Text>
            <Text style={[styles.dateText, { textAlign: 'right', flex: 1 }]}>Date: {new Date().toLocaleDateString()}</Text>
          </View>
        </View>
      </View>
    </Page>
  </Document>
);

const ContractPreview: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [clientSignatures, setClientSignatures] = useState<{ [key: string]: string }>({});
  const [ownerSignature, setOwnerSignature] = useState<string>('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [clientNames, setClientNames] = useState<string[]>([]);
  const clientSigRefs = useRef<{ [key: string]: SignatureCanvas | null }>({});
  const ownerSigRef = useRef<SignatureCanvas | null>(null);
  
  // Add new state for editable contract terms
  const [contractTerms, setContractTerms] = useState({
    services: 'Provider agrees to provide services for the project named above.',
    payment: 'Client agrees to pay the fees as specified in separate invoice(s).',
    intellectualProperty: 'Provider retains all intellectual property rights to all work created. Client is granted a license to use the deliverables as specified in a separate agreement.',
    cancellation: 'Cancellation policy and fees will be specified in a separate agreement.'
  });
  
  // State for typed signatures
  const [ownerTypedName, setOwnerTypedName] = useState<string>('');
  const [clientTypedNames, setClientTypedNames] = useState<{ [key: string]: string }>({});
  const [clientSignatureModes, setClientSignatureModes] = useState<{ [key: string]: 'draw' | 'type' }>({});
  
  // Tab state
  const [activeTab, setActiveTab] = useState<'contract' | 'signatures' | 'preview'>('contract');
  
  // Success message state
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const navigate = useNavigate();

  // Auto-hide success message after 3 seconds
  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => {
        setShowSuccess(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [showSuccess]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);

      try {
        // Load project data
        if (!projectId) {
          throw new Error('No project ID provided');
        }

        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError) {
          throw new Error(`Error fetching user: ${userError.message}`);
        }
        setCurrentUser(userData.user);

        const { data: projectData, error: projectError } = await supabase
          .from('projects')
          .select(`
            *,
            participants:project_participants(
              id,
              client:clients(id, full_name, email)
            )
          `)
          .eq('id', projectId)
          .single();

        if (projectError) {
          throw new Error(`Error loading project: ${projectError.message}`);
        }

        if (!projectData) {
          throw new Error('Project not found');
        }

        setProject(projectData);

        // Parse client names from client_name field or participants
        const clients: string[] = [];
        
        if (projectData.client_name) {
          // Split names by comma if multiple clients
          const names = projectData.client_name.split(',').map((name: string) => name.trim());
          clients.push(...names);
        } else if (projectData.participants && projectData.participants.length > 0) {
          // Get names from participants
          projectData.participants.forEach((participant: any) => {
            if (participant.client && participant.client.full_name) {
              clients.push(participant.client.full_name);
            }
          });
        }

        // Default if no clients found
        if (clients.length === 0) {
          clients.push('Client');
        }

        setClientNames(clients);

        // Initialize signature state for each client
        const initialSignatures: { [key: string]: string } = {};
        clients.forEach(client => {
          initialSignatures[client] = '';
        });
        setClientSignatures(initialSignatures);

      } catch (err) {
        console.error('Error in loadData:', err);
        setError(err instanceof Error ? err.message : 'An error occurred');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [projectId]);

  useEffect(() => {
    if (clientNames.length > 0) {
      // Initialize client typed names state
      const initialClientTypedNames: { [key: string]: string } = {};
      const initialClientSignatureModes: { [key: string]: 'draw' | 'type' } = {};
      clientNames.forEach(name => {
        initialClientTypedNames[name] = '';
        initialClientSignatureModes[name] = 'draw';
      });
      setClientTypedNames(initialClientTypedNames);
      setClientSignatureModes(initialClientSignatureModes);
    }
  }, [clientNames]);

  const clearSignature = (type: 'client' | 'owner', clientName?: string) => {
    if (type === 'owner') {
      setOwnerSignature('');
    }
  };

  // Function to generate signature from text
  const generateSignatureFromText = (text: string, color: string = '#000000'): string => {
    // Create a canvas element
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 120;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    
    // Set canvas background to transparent instead of white
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Configure font - use a cursive font for signature-like appearance
    let fontSize = Math.min(60, 400 / (text.length * 0.7)); // Adjust size based on text length
    fontSize = Math.max(fontSize, 30); // Ensure minimum size
    
    ctx.font = `italic ${fontSize}px 'Dancing Script', 'Segoe Script', 'Comic Sans MS', cursive, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    
    // Draw text in the center of the canvas
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
    
    // Return data URL representing the image with transparency
    return canvas.toDataURL('image/png');
  };

  // Generate a signature from typed name
  const handleGenerateSignature = (type: 'client' | 'owner', clientName?: string) => {
    if (type === 'owner') {
      if (!ownerTypedName.trim()) return;
      const signatureImg = generateSignatureFromText(ownerTypedName);
      setOwnerSignature(signatureImg);
    }
  };

  const downloadPDF = async () => {
    if (!project) return;

    try {
      setLoading(true);
      const MyDocument = () => createContractDocument(project, clientNames, clientSignatures, ownerSignature, currentUser, contractTerms);
      
      const blob = await pdf(<MyDocument />).toBlob();
      
      // Save the PDF to project files
      try {
        const fileUrl = await saveContractToProject(blob);
        
        // Show success message with link
        toast.success(
          <div className="flex flex-col">
            <span>Contract saved and ready to download</span>
            {fileUrl && (
              <div className="mt-2 text-xs flex items-center">
                <a 
                  href={fileUrl} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline truncate max-w-[200px]"
                >
                  {fileUrl.split('/').pop()}
                </a>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(fileUrl);
                    toast.success('Link copied to clipboard');
                  }}
                  className="ml-2 p-1 bg-gray-100 rounded hover:bg-gray-200"
                  title="Copy link"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                  </svg>
                </button>
              </div>
            )}
          </div>,
          { duration: 5000 }
        );
        
        // Save the URL to state for future reference
        if (fileUrl) {
          setSuccessMessage(`Contract saved. URL: ${fileUrl}`);
          setShowSuccess(true);
        }
        
        // Continue with download
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${project.project_name}-contract.pdf`;
        link.click();
        URL.revokeObjectURL(url);
        
        // Redirect to the project view with files tab active after a short delay
        setTimeout(() => {
          navigate(`/projects/${projectId}?tab=files`);
        }, 2000); // 2 second delay to allow user to see the success message
        
      } catch (saveError) {
        console.error("Error saving to project files:", saveError);
        toast.error("Could not save to project files, but download will continue");
        
        // Continue with download only
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${project.project_name}-contract.pdf`;
        link.click();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('Error generating PDF:', err);
      setError('Failed to generate PDF');
    } finally {
      setLoading(false);
    }
  };

  // Function to save contract to project files
  const saveContractToProject = async (pdfBlob: Blob) => {
    if (!project || !projectId) {
      throw new Error("Project information is missing");
    }

    try {
      // Get current user
      const { data: userData } = await supabase.auth.getUser();
      if (!userData?.user?.id) {
        console.warn("No authenticated user found, proceeding anyway");
      }
      
      // Create a simple unique filename
      const timestamp = Date.now();
      const cleanProjectName = project.project_name
        .replace(/[^a-zA-Z0-9]/g, '-')
        .toLowerCase();
      const fileName = `contract-${cleanProjectName}-${timestamp}.pdf`;
      
      // Use the path structure that ProjectDetailView searches for
      const filePath = `projects/${projectId}/contracts/${fileName}`;
      
      console.log("Attempting to upload contract:", filePath);
      console.log("File size:", pdfBlob.size, "bytes");
      
      // Upload to the project folder structure
      const { data, error } = await supabase.storage
        .from('project-files')
        .upload(filePath, pdfBlob, {
          contentType: 'application/pdf',
          upsert: true
        });
      
      if (error) {
        console.error("Upload failed:", error);
        throw error;
      }
      
      console.log("Upload succeeded:", data);
      
      // Get the public URL 
      const { data: publicUrlData } = supabase.storage
        .from('project-files')
        .getPublicUrl(filePath);
      
      const fileUrl = publicUrlData?.publicUrl;
      console.log("Public URL:", fileUrl);
      
      // Try to insert a record into the project_files table
      try {
        const fileRecord = {
          project_id: projectId,
          file_name: fileName,
          file_path: filePath,
          file_type: 'application/pdf',
          file_size: pdfBlob.size,
          file_url: fileUrl,
          file_category: 'contract',
          created_by: userData?.user?.id
        };
        
        console.log("Attempting to insert record into project_files table:", fileRecord);
        
        const { data: insertData, error: insertError } = await supabase
          .from('project_files')
          .insert(fileRecord);
        
        if (insertError) {
          console.error("Failed to insert record into project_files table:", insertError);
          console.log("Contract still uploaded to storage successfully");
        } else {
          console.log("Record inserted into project_files table successfully");
        }
      } catch (tableError) {
        console.error("Error with project_files table operation:", tableError);
      }
      
      // Update project notes with the link
      try {
        const { data: projectData } = await supabase
          .from('projects')
          .select('notes')
          .eq('id', projectId)
          .single();
          
        const currentNotes = projectData?.notes || '';
        const newNote = `\n\n---\nContract saved on ${new Date().toLocaleString()}\nDownload: ${fileUrl}`;
        
        await supabase
          .from('projects')
          .update({ notes: currentNotes + newNote })
          .eq('id', projectId);
          
        console.log("Project notes updated with contract link");
      } catch (notesError) {
        console.error("Failed to update project notes:", notesError);
      }
      
      return fileUrl;
    } catch (error) {
      console.error("Error in saveContractToProject:", error);
      throw error;
    }
  };

  // Function to save contract to project files without downloading
  const saveToProject = async () => {
    if (!project) return;
    
    try {
      setLoading(true);
      const MyDocument = () => createContractDocument(project, clientNames, clientSignatures, ownerSignature, currentUser, contractTerms);
      const blob = await pdf(<MyDocument />).toBlob();
      
      const fileUrl = await saveContractToProject(blob);
      
      // Show success message with link to file
      toast.success(
        <div className="flex flex-col">
          <span>Contract saved to project files</span>
          {fileUrl && (
            <div className="mt-2 text-xs flex items-center">
              <a 
                href={fileUrl} 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline truncate max-w-[200px]"
              >
                {fileUrl.split('/').pop()}
              </a>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(fileUrl);
                  toast.success('Link copied to clipboard');
                }}
                className="ml-2 p-1 bg-gray-100 rounded hover:bg-gray-200"
                title="Copy link"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                </svg>
              </button>
            </div>
          )}
        </div>,
        { duration: 5000 }
      );
      
      // Save the URL to state for future reference
      if (fileUrl) {
        setSuccessMessage(`Contract saved. URL: ${fileUrl}`);
        setShowSuccess(true);
      }
      
      // Redirect to the project view with files tab active after a short delay
      setTimeout(() => {
        navigate(`/projects/${projectId}?tab=files`);
      }, 2000);
    } catch (err) {
      console.error('Error saving contract:', err);
      toast.error('Failed to save contract: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Spinner size="h-12 w-12" />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="bg-white rounded-lg shadow p-6 text-center">
          <h2 className="text-xl font-semibold text-red-600 mb-2">Error</h2>
          <p className="text-gray-700">{error || 'Failed to load contract'}</p>
          <button 
            onClick={() => window.history.back()}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header with navigation */}
      <div className="bg-white shadow">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <button 
                onClick={() => window.history.back()}
                className="mr-4 text-gray-600 hover:text-gray-800"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-xl font-semibold truncate">Contract for {project.project_name}</h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <button 
                onClick={saveToProject}
                className="flex items-center px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700 shadow-sm text-sm"
              >
                <Save className="w-4 h-4 mr-1" />
                <span>Save to Project</span>
              </button>
              <button 
                onClick={downloadPDF}
                className="flex items-center px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 shadow-sm text-sm"
              >
                <Download className="w-4 h-4 mr-1" />
                <span>Download</span>
              </button>
              <button 
                onClick={() => window.print()}
                className="flex items-center px-3 py-1.5 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 shadow-sm text-sm"
              >
                <Printer className="w-4 h-4 mr-1" />
                <span>Print</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="container mx-auto px-4 mt-4">
        <div className="flex border-b border-gray-200">
          <button 
            className={`px-4 py-2 border-b-2 font-medium text-sm ${activeTab === 'contract' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
            onClick={() => setActiveTab('contract')}>
            Contract Details
          </button>
          <button 
            className={`px-4 py-2 border-b-2 font-medium text-sm ${activeTab === 'signatures' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
            onClick={() => setActiveTab('signatures')}>
            Signatures
          </button>
          <button 
            className={`px-4 py-2 border-b-2 font-medium text-sm ${activeTab === 'preview' ? 'border-blue-500 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
            onClick={() => setActiveTab('preview')}>
            PDF Preview
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="container mx-auto px-4 py-4 pb-20">
        {/* Contract Tab */}
        {activeTab === 'contract' && (
          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="text-2xl font-semibold text-center mb-4">Service Agreement</h2>

            {/* Project Details */}
            <div className="mb-6">
              <h3 className="text-lg font-medium mb-3">Project Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Project Name</p>
                  <p className="font-medium">{project.project_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Project Type</p>
                  <p className="font-medium">{project.project_type}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 mb-1">Date</p>
                  <p className="font-medium">
                    {new Date(project.start_date).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                </div>
                {project.timezone && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Time Zone</p>
                    <p className="font-medium">{project.timezone}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Contract Text - Now Editable */}
            <div className="mb-6 prose max-w-none">
              <p>This Service Agreement ("Agreement") is entered into as of the date of signature below, by and between:</p>
              
              <p>
                <strong>Service Provider:</strong> {currentUser?.email || 'Service Provider'} ("Provider")
              </p>
              
              <p>
                <strong>Client:</strong> {clientNames.join(', ')} ("Client")
              </p>
              
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">1. SERVICES</label>
                <textarea
                  value={contractTerms.services}
                  onChange={(e) => setContractTerms({...contractTerms, services: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
              </div>
              
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">2. PAYMENT</label>
                <textarea
                  value={contractTerms.payment}
                  onChange={(e) => setContractTerms({...contractTerms, payment: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
              </div>
              
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">3. INTELLECTUAL PROPERTY</label>
                <textarea
                  value={contractTerms.intellectualProperty}
                  onChange={(e) => setContractTerms({...contractTerms, intellectualProperty: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
              </div>
              
              <div className="mb-4">
                <label className="block font-medium text-gray-700 mb-1">4. CANCELLATION</label>
                <textarea
                  value={contractTerms.cancellation}
                  onChange={(e) => setContractTerms({...contractTerms, cancellation: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
              </div>
            </div>
          </div>
        )}

        {/* Signatures Tab */}
        {activeTab === 'signatures' && (
          <div className="bg-white rounded-lg shadow p-4 overflow-visible">
            <h3 className="text-lg font-medium mb-4">Signatures</h3>
            
            {/* Client signatures */}
            {clientNames.map((clientName, index) => (
              <div key={index} className="mb-6 last:mb-0">
                <div className="border rounded-lg p-4 bg-white shadow-sm">
                  <div className="mb-3">
                    <h4 className="font-medium">Client: {clientName}</h4>
                    <p className="text-sm text-gray-500">Signature will be collected separately</p>
                  </div>
                  
                  <p className="text-sm text-gray-500 mt-3">
                    Client will sign the contract after receiving it
                  </p>
                  
                  <p className="text-sm text-gray-500 mt-3">
                    Date: {new Date().toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
            
            {/* Service Provider signature */}
            <div className="mt-6">
              <div className="border rounded-lg p-4 bg-white shadow-sm">
                <div className="mb-3">
                  <h4 className="font-medium">Service Provider: {currentUser?.email || 'Service Provider'}</h4>
                  <p className="text-sm text-gray-500">Please enter your name below to generate a signature</p>
                </div>
                
                <div className="mb-4">
                  <div className="mb-3">
                    <label htmlFor="owner-signature" className="block text-sm text-gray-600">
                      Enter your name:
                    </label>
                    <input
                      id="owner-signature"
                      type="text"
                      value={ownerTypedName}
                      onChange={(e) => setOwnerTypedName(e.target.value)}
                      placeholder="Type your full name"
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  
                  {ownerSignature && (
                    <div className="bg-gray-50 rounded-lg h-40 w-full flex justify-center items-center">
                      <img 
                        src={ownerSignature} 
                        alt="Service provider signature" 
                        className="max-h-full max-w-full" 
                        style={{ background: 'transparent' }}
                      />
                    </div>
                  )}
                </div>
                
                <div className="flex justify-between">
                  <button 
                    onClick={() => setOwnerSignature('')}
                    className="flex items-center px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-100"
                  >
                    <Eraser className="w-4 h-4 mr-1" />
                    <span>Clear</span>
                  </button>
                  
                  <button 
                    onClick={() => handleGenerateSignature('owner')}
                    className="flex items-center px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
                    disabled={!ownerTypedName.trim()}
                  >
                    <span>Generate Signature</span>
                  </button>
                </div>
                
                <p className="text-sm text-gray-500 mt-3">
                  Date: {new Date().toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* PDF Preview Tab */}
        {activeTab === 'preview' && (
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-lg font-medium mb-3">PDF Preview</h3>
            <div className="border rounded-lg p-2 bg-gray-50" style={{ height: '75vh' }}>
              <PDFViewer width="100%" height="100%" className="rounded">
                {createContractDocument(project, clientNames, clientSignatures, ownerSignature, currentUser, contractTerms)}
              </PDFViewer>
            </div>
          </div>
        )}
      </div>

      {/* Loading overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded-lg shadow-lg flex flex-col items-center">
            <Spinner size="h-12 w-12" />
            <p className="text-gray-700 mt-4">Processing your contract...</p>
          </div>
        </div>
      )}

      {/* Success message notification */}
      {showSuccess && (
        <div className="fixed top-4 right-4 bg-green-100 border-l-4 border-green-500 p-4 rounded shadow-md z-50 max-w-md">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-green-800">{successMessage}</p>
            </div>
            <div className="ml-auto pl-3">
              <div className="-mx-1.5 -my-1.5">
                <button onClick={() => setShowSuccess(false)} className="inline-flex rounded-md p-1.5 text-green-500 hover:bg-green-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                  <span className="sr-only">Dismiss</span>
                  <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ContractPreview; 