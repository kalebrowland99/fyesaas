import React, { useRef, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { Model } from 'survey-core';
import { Survey } from 'survey-react-ui';
import "survey-creator-core/survey-creator-core.min.css";
import SignatureInput from './SignatureInput';
import './survey-theme-override.css';
// import { IconLink } from '@tabler/icons-react';
import { Link } from 'lucide-react';
import { createRoot, Root } from 'react-dom/client';
import Spinner from '../common/Spinner';

import jsPDF from 'jspdf';
import { recordProjectEvent } from '../../lib/activityService';

// Add custom type to handle root instance
declare global {
  interface HTMLDivElement {
    rootInstance?: Root;
  }
}

const minimalContractTemplate = {
  title: 'Contract Agreement',
  description: 'A simple contract between two parties.',
  pages: [
    {
      name: 'Contract Details',
      elements: [
        { type: 'text', name: 'clientName', title: 'Client Name', isRequired: true },
        { type: 'text', name: 'clientEmail', title: 'Client Email', inputType: 'email', isRequired: true, validators: [{ type: 'email' }] },
        { type: 'text', name: 'providerName', title: 'Provider Name', isRequired: true },
        { type: 'text', name: 'contractTitle', title: 'Contract Title', isRequired: true },
        { type: 'comment', name: 'scope', title: 'Scope/Description', isRequired: true },
        { type: 'text', name: 'effectiveDate', title: 'Effective Date', inputType: 'date', isRequired: true },
        // Signature fields will be added programmatically using custom rendering
      ]
    }
  ],
  showCompletedPage: false,
  completeText: "", // Empty button text
  showCompleteButton: false, // Hide the complete button
};

async function generatePreviewContractPDF(formData: any, providerSignatureData: string | null) {
  const doc = new jsPDF();
  const answers = formData || {};
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  const contentWidth = pageWidth - (margin * 2);

  // Add header and branding
  doc.setFillColor(50, 50, 50);
  doc.rect(0, 0, pageWidth, 25, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('SERVICE AGREEMENT', pageWidth / 2, 15, { align: 'center' });

  // Reset styling for content
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');

  // Add document title - REDUCED SPACING
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text(answers.contractTitle || 'Contract Agreement', margin, 40);

  // Add date in right corner
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const currentDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  doc.text(`Date: ${currentDate}`, pageWidth - margin, 40, { align: 'right' });

  // Add divider
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, 43, pageWidth - margin, 43);

  // Party information - REDUCED SPACING
  let yPos = 50;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('CLIENT:', margin, yPos);
  doc.text('SERVICE PROVIDER:', pageWidth / 2, yPos);

  yPos += 7;
  doc.setFont('helvetica', 'normal');
  doc.text(answers.clientName || '', margin, yPos);
  doc.text(answers.providerName || '', pageWidth / 2, yPos);

  yPos += 12; // REDUCED FROM 15

  // Add effective date
  doc.setFont('helvetica', 'bold');
  doc.text(`Effective Date: ${answers.effectiveDate || ''}`, margin, yPos);

  yPos += 12; // REDUCED FROM 15

  // Add section heading
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('SCOPE OF WORK', margin, yPos);

  yPos += 6; // REDUCED FROM 8

  // Add scope with word wrapping
  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');

  // Split scope into paragraphs and add with proper wrapping
  const scope = answers.scope || '';

  // Multi-page text handling
  const lineHeight = 7; // Line height in points
  const scopeLines = doc.splitTextToSize(scope, contentWidth);
  const signatureSectionHeight = 70; // Estimated height for the signature block + title
  const gapBeforeSignatures = 10; // Space between end of scope/divider and signature block

  let yPosAfterScopeTextOnItsPage = yPos; // Initialize with yPos before scope text

  // Calculate how many lines of scope would fit on the *first* page if signatures also had to fit
  const availableHeightForScopeIfSigsOnSamePage = pageHeight - margin - yPos - (signatureSectionHeight + gapBeforeSignatures);
  const initialLinesPerPageWithSigs = Math.floor(availableHeightForScopeIfSigsOnSamePage / lineHeight);

  if (scopeLines.length > initialLinesPerPageWithSigs) {
    // Scope is too long to fit on the first page *with* signatures, or will paginate anyway.
    // Draw first part of scope on current page.
    const linesForFirstPage = Math.floor((pageHeight - margin - yPos - 10 /* min bottom padding */) / lineHeight);
    const firstPageText = scopeLines.slice(0, linesForFirstPage);
    doc.text(firstPageText, margin, yPos);
    yPosAfterScopeTextOnItsPage = yPos + firstPageText.length * lineHeight;

    let remainingLines = scopeLines.slice(linesForFirstPage);
    while (remainingLines.length > 0) {
      doc.addPage();
      const yPosOnNewPage = margin + 10;
      // Calculate lines for a full new page of scope
      const linesOnThisNewPage = Math.floor((pageHeight - margin - yPosOnNewPage - 10 /* min bottom padding */) / lineHeight);
      const pageText = remainingLines.slice(0, linesOnThisNewPage);
      doc.text(pageText, margin, yPosOnNewPage);
      yPosAfterScopeTextOnItsPage = yPosOnNewPage + pageText.length * lineHeight;
      remainingLines = remainingLines.slice(linesOnThisNewPage);
      if (pageText.length === 0 && remainingLines.length > 0) { // Safety break for miscalculation
        console.warn("Potential infinite loop in PDF scope pagination");
        break;
      }
    }
    // Scope text has finished. yPosAfterScopeTextOnItsPage is the end of scope on its last page.
    // Now decide where signatures go.
    const spaceLeftOnLastScopePage = pageHeight - margin - yPosAfterScopeTextOnItsPage;
    if (spaceLeftOnLastScopePage < (signatureSectionHeight + gapBeforeSignatures)) {
      doc.addPage();
      yPos = margin + 10; // Signatures start on a new page, divider will be at this yPos
    } else {
      yPos = yPosAfterScopeTextOnItsPage + gapBeforeSignatures; // Signatures on same page
    }
  } else {
    // Scope is short enough to fit on the initial page, and signatures will also fit.
    doc.text(scopeLines, margin, yPos);
    yPosAfterScopeTextOnItsPage = yPos + scopeLines.length * lineHeight;
    yPos = yPosAfterScopeTextOnItsPage + gapBeforeSignatures; // Add gap before signature divider
  }

  // Add divider before signatures
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, yPos, pageWidth - margin, yPos);

  yPos += 8; // REDUCED FROM 15

  // Add signatures section with better layout
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('SIGNATURES', margin, yPos);

  yPos += 10; // REDUCED FROM 20

  // Two-column signature layout
  const signatureBoxWidth = (contentWidth - 10) / 2;

  // Provider signature on left
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Provider Signature:', margin, yPos);

  if (providerSignatureData) {
    try {
      // Position the signature image properly
      doc.addImage(providerSignatureData, 'PNG', margin, yPos + 5, signatureBoxWidth * 0.8, 25);
    } catch (e) {
      console.error("Error adding provider image:", e);
      doc.text("[Signature Image Error]", margin, yPos + 15);
    }
  } else {
    // Draw signature line
    doc.setDrawColor(100, 100, 100);
    doc.line(margin, yPos + 25, margin + signatureBoxWidth - 10, yPos + 25);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.text("[Not Signed Yet]", margin, yPos + 30);
  }

  // Provider name and date under signature
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(answers.providerName || 'Provider', margin, yPos + 35); // REDUCED FROM 45
  doc.text(`Date: ${currentDate}`, margin, yPos + 40); // REDUCED FROM 50

  // Client signature on right
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  const clientSigX = margin + signatureBoxWidth + 10;
  doc.text('Client Signature:', clientSigX, yPos);

  // Draw signature line
  doc.setDrawColor(100, 100, 100);
  doc.line(clientSigX, yPos + 25, clientSigX + signatureBoxWidth - 10, yPos + 25);

  // Add "to be signed" note
  doc.setFontSize(9);
  doc.setFont('helvetica', 'italic');
  doc.text("(To be signed by client)", clientSigX, yPos + 30);

  // Client name and date placeholder
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(answers.clientName || 'Client', clientSigX, yPos + 35); // REDUCED FROM 45
  doc.text("Date: _________________", clientSigX, yPos + 40); // REDUCED FROM 50

  return doc.output('blob');
}

const ContractFormBuilder: React.FC = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [generatingLink, setGeneratingLink] = useState(false);
  const [project, setProject] = useState<any | null>(null);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signingUrl, setSigningUrl] = useState<string | null>(null);
  const [providerSignature, setProviderSignature] = useState<string>('');
  const [formData, setFormData] = useState<any>(null);
  const survey = useRef(new Model(minimalContractTemplate));
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const getUserId = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUserId(user?.id || null);
    };
    getUserId();
  }, []);

  useEffect(() => {
    const fetchProject = async () => {
      if (!projectId) return;
      setLoading(true);
      setError(null);
      let projectData: any = null;
      let fetchedClientEmail: string | null = null;

      try {
        const { data: projData, error: projError } = await supabase
          .from('projects')
          .select('*')
          .eq('id', projectId)
          .single();

        if (projError) throw projError;
        if (!projData) throw new Error('Project not found.');
        projectData = projData;

        const clientNameToSearch = projectData.client_name;
        if (clientNameToSearch && projectData.user_id) {
          console.log(`Searching for client email for: ${clientNameToSearch}`);
          const { data: clientData, error: clientError } = await supabase
            .from('clients')
            .select('email')
            .eq('full_name', clientNameToSearch)
            .eq('user_id', projectData.user_id)
            .maybeSingle();

          if (clientError) {
            console.warn('Error fetching client email:', clientError.message);
          } else if (clientData?.email) {
            fetchedClientEmail = clientData.email;
            console.log(`Found client email: ${fetchedClientEmail}`);
          } else {
            console.warn(`Client email not found for name: ${clientNameToSearch}`);
          }
        } else {
          console.log('Project has no client name or user ID, cannot search for email.');
        }

        setProject({
          ...projectData,
          client_email: fetchedClientEmail
        });

        survey.current.data = {
          clientName: projectData.client_name || '',
          providerName: projectData.owner_name || '',
          contractTitle: `Contract for ${projectData.project_name || ''}`,
          scope: projectData.notes || '',
          clientEmail: fetchedClientEmail || '',
        };

      } catch (err: any) {
        console.error("Error fetching project data:", err);
        setError(`Failed to load project details: ${err.message}`);
        setProject(null);
      } finally {
        setLoading(false);
      }
    };
    fetchProject();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  useEffect(() => {
    // Initialize survey with custom rendering for signatures
    const model = survey.current;

    // Configure SurveyJS to hide the complete button
    model.showCompletedPage = false;
    model.showCompleteButton = false; // Try to disable the complete button
    model.completeText = ""; // Empty text to make button less visible if it still shows

    // Set up complete handler to generate link
    model.onComplete.add((sender) => {
      const formData = sender.data;
      setFormData(formData);

      // Only proceed if signature is provided
      if (providerSignature) {
        handleGenerateLink(formData);
      }
    });

    // Remove any existing signature containers to prevent duplicates
    const clearExistingSignatures = () => {
      const existingSignatures = document.querySelectorAll('.signature-section');
      existingSignatures.forEach(el => el.remove());
      const existingContainers = document.querySelectorAll('#providerSignatureContainer');
      existingContainers.forEach(el => el.remove());
    };

    // Add custom rendering for signature components
    model.onAfterRenderQuestion.add((survey, options) => {
      if (options.question.name === "effectiveDate") {
        const questionElement = options.htmlElement;

        // Logic to make the date input field clickable to open the calendar
        try {
          console.log('[ContractFormBuilder] Setting up calendar click for effectiveDate...');
          const dateInput = questionElement.querySelector('input[type="date"].sd-input') as HTMLInputElement | null;
          console.log('[ContractFormBuilder] dateInput:', dateInput);

          if (dateInput) {
            dateInput.style.cursor = 'pointer'; // Indicate clickability
            dateInput.addEventListener('click', (event) => {
              console.log('[ContractFormBuilder] Date input clicked. Attempting to show picker...');
              if (typeof dateInput.showPicker === 'function') {
                try {
                  dateInput.showPicker();
                  console.log('[ContractFormBuilder] Called dateInput.showPicker()');
                } catch (e) {
                  console.error('[ContractFormBuilder] Error calling showPicker():', e);
                }
              } else {
                console.warn('[ContractFormBuilder] dateInput.showPicker() is not a function. Browser might not support it or SurveyJS uses a custom picker not triggered this way.');
              }
            });
            console.log('[ContractFormBuilder] Event listener added to dateInput to call showPicker().');
          } else {
            if (!dateInput) { // This condition is a bit redundant due to the outer if(dateInput)
              console.warn('[ContractFormBuilder] Date input display element (input[type="date"].sd-input) not found for effectiveDate.');
            }
            // No need to warn about calendarTrigger here as we are not using it in this approach
          }
        } catch (e) {
          console.error('[ContractFormBuilder] Error in setting up click listener for date input:', e);
        }

        // First clear any existing signatures to prevent duplicates
        clearExistingSignatures();

        const container = options.htmlElement.querySelector(".sv_q_footer") || options.htmlElement;

        // Add spacer
        const spacer = document.createElement("div");
        spacer.style.marginTop = "40px";
        container.appendChild(spacer);

        // Remove client signature section - no longer needed
        // Create a container for provider signature only
        const providerSignatureContainer = document.createElement("div");
        providerSignatureContainer.id = "providerSignatureContainer";
        providerSignatureContainer.style.marginBottom = "32px";
        container.appendChild(providerSignatureContainer);

        // Render provider signature component into the container
        const signatureRoot = document.createElement("div");
        providerSignatureContainer.appendChild(signatureRoot);

        // Use React to render the SignatureInput component
        const renderSignatureInput = () => {
          const root = createRoot(signatureRoot);
          root.render(
            <SignatureInput
              label="Your Signature"
              value={providerSignature}
              onChange={(signature) => {
                setProviderSignature(signature);
                // Update complete button state
                document.querySelector(".sv_complete_btn")?.classList.toggle(
                  "signature-provided",
                  !!signature
                );
              }}
              autoUpdate={false} // Use manual save mode for contract builder
            />
          );

          // Store the root for cleanup
          signatureRoot.rootInstance = root;
        };

        renderSignatureInput();

        // Style the complete button to show it's disabled until signature is provided
        const completeBtn = document.querySelector(".sv_complete_btn");
        if (completeBtn) {
          completeBtn.classList.add(providerSignature ? "signature-provided" : "");

          // Override the complete button click handler
          completeBtn.addEventListener("click", (e) => {
            if (!providerSignature) {
              e.preventDefault();
              e.stopPropagation();
              setError("Please add your signature before generating the contract.");
            }
          });
        }
      }
    });

    // Initial render
    // Force a re-render of the survey to ensure signatures appear
    model.render();

    // Cleanup on unmount
    return () => {
      model.onComplete.clear();
      model.onAfterRenderQuestion.clear();
      // Clean up any rendered components
      const container = document.getElementById("providerSignatureContainer");
      if (container) {
        const signatureRoot = container.querySelector("div");
        if (signatureRoot && signatureRoot.rootInstance) {
          signatureRoot.rootInstance.unmount();
        }
      }
    };
  }, [providerSignature]);

  const handleGenerateLink = async (formDataFromSurvey?: any) => {
    // Use either the passed formData or the state formData
    const dataToUse = formDataFromSurvey || formData;

    // Get client name and email from the form data directly
    const clientNameForContract = dataToUse?.clientName;
    const clientEmailForContract = dataToUse?.clientEmail;

    if (!dataToUse || !providerSignature || !projectId || !userId || !project || !clientNameForContract || !clientEmailForContract) {
      setError('Please complete all form fields, including Client Name and Client Email, and add your signature.');
      return;
    }

    setGeneratingLink(true);
    setError(null);
    setSuccess(false);
    setSigningUrl(null);
    let contractId = null;
    let previewPdfFilePath = null;
    let contractTitle = dataToUse.contractTitle || minimalContractTemplate.title;
    let previewPdfPublicUrl: string | null = null;

    try {
      const signaturesData = {
        provider: {
          signed_at: new Date().toISOString(),
          signature_data: providerSignature,
        },
        client: null
      };

      const surveyJsonWithData = {
        ...minimalContractTemplate,
        data: dataToUse
      };
      const contractContentString = JSON.stringify(surveyJsonWithData);

      const contractPayload = {
        project_id: projectId,
        user_id: userId,
        created_by: userId,
        title: contractTitle,
        content: contractContentString,
        signatures: signaturesData,
        status: 'awaiting_client_signature',
        pdf_url: null
      };

      console.log("Saving contract data...");
      const { data: contractData, error: contractError } = await supabase
        .from('contracts')
        .insert([contractPayload])
        .select()
        .single();

      if (contractError) throw contractError;
      if (!contractData) throw new Error('Failed to save contract.');
      contractId = contractData.id;
      console.log("Contract saved with ID:", contractId);

      try {
        console.log("Recording contract created activity...");
        await recordProjectEvent(
          projectId!,
          'contract_created',
          `Contract '${contractTitle}' created and sent for signature.`,
          {
            entity_id: contractId,
            entity_name: contractTitle,
            entity_type: 'contract'
          }
        );
      } catch (activityError) {
        console.error("Error recording contract_created activity:", activityError);
      }

      console.log("Generating preview PDF...");
      const previewPdfBlob = await generatePreviewContractPDF(dataToUse, providerSignature);
      const timestamp = Date.now();
      const previewFileName = `preview_contract_${contractId}_${timestamp}.pdf`;
      previewPdfFilePath = `projects/${projectId}/contracts/${previewFileName}`;

      console.log("Uploading preview PDF...");
      const { error: uploadError } = await supabase.storage
        .from('project-files')
        .upload(previewPdfFilePath, previewPdfBlob, {
          contentType: 'application/pdf',
          upsert: false,
        });

      if (uploadError) {
        console.error("Error uploading preview PDF:", uploadError);
        // Decide if this should be a fatal error or just a warning
        // For now, we'll log and continue, but the file link might be broken
      } else {
        // Get the public URL of the uploaded preview PDF
        const { data: urlData } = supabase.storage
          .from('project-files')
          .getPublicUrl(previewPdfFilePath);

        previewPdfPublicUrl = urlData?.publicUrl || null;
        console.log("Preview PDF Public URL:", previewPdfPublicUrl);

        // Insert into project_files table
        const projectFilePayload = {
          project_id: projectId,
          file_name: contractTitle, // Use contract title as file name
          file_path: previewPdfFilePath,
          file_type: 'application/pdf',
          file_size: previewPdfBlob.size,
          file_url: previewPdfPublicUrl, // Use the public URL from storage
          file_category: 'contract',
          created_by: userId,
          // Link the file ID to the contract ID? Maybe add a contract_id column?
          // For now, we rely on naming conventions and category
        };

        console.log("Inserting contract entry into project_files...");
        const { error: projectFileError } = await supabase
          .from('project_files')
          .insert([projectFilePayload]);

        if (projectFileError) {
          console.error("Error inserting into project_files:", projectFileError);
          // Again, decide how to handle this error. Log for now.
        }
      }

      console.log("Generating signing token...");
      const token = crypto.randomUUID();
      const url = `${window.location.origin}/sign/${token}`;

      console.log("Creating signature request record...");
      // const placeholderEmail = 'email-not-found@local'; // No longer needed as email is required from form
      // const emailToInsert = clientEmail || placeholderEmail; // Use clientEmailForContract

      console.log("Saving signing information...");
      const { error: signatureError } = await supabase
        .from('contract_signatures')
        .insert([
          {
            contract_id: contractId,
            project_id: projectId,
            client_email: clientEmailForContract, // Use email from form
            client_name: clientNameForContract,  // Use name from form
            token: token,
            signing_url: url,
            created_by: userId,
            is_signed: false,
            preview_pdf_url: previewPdfPublicUrl
          }
        ]);

      if (signatureError) throw signatureError;

      if (!clientEmailForContract) { // Should not happen due to form validation, but good to check
        console.warn(`Client email was not found in the form data.`);
      }

      setSigningUrl(url);
      setSuccess(true);
      console.log("Signing link generated successfully.");

    } catch (err: any) {
      console.error("Error generating signing link:", err);
      setError(err.message || 'Failed to generate signing link.');
    } finally {
      setGeneratingLink(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
        <Spinner size="h-12 w-12" />
        <p className="mt-4 text-lg text-gray-700">Loading project details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-lg w-full">
          <div className="text-red-500 flex items-center mb-4">
            <svg className="w-6 h-6 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h2 className="text-xl font-bold">Error</h2>
          </div>
          <p className="text-gray-700 mb-6">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-gray-900 hover:bg-black text-white py-2 px-4 rounded-md transition-colors duration-150"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gray-900 text-white py-6 px-6 shadow-md">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold">
            {project?.project_name ? `Contract for ${project.project_name}` : 'Create Contract'}
          </h1>
          <p className="text-gray-300 mt-1">Complete the form below to generate a contract</p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        {loading && <p className="text-center py-4">Loading project details...</p>}
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-red-700">{error}</p>
              </div>
            </div>
          </div>
        )}

        {projectId && (
          <div className="text-center text-sm text-gray-500 mb-6">
            Project ID: {projectId}
          </div>
        )}

        {generatingLink && (
          <div className="bg-gray-100 rounded-lg p-6 text-center mb-6">
            <div className="flex justify-center">
              <Spinner size="h-8 w-8" />
            </div>
            <p className="mt-3 text-gray-700">Generating Signing Link...</p>
          </div>
        )}

        {success && signingUrl && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-6 mb-6">
            <div className="text-center">
              <svg className="h-12 w-12 text-green-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <h2 className="text-xl font-bold text-green-800 mb-2">Signing Link Generated Successfully!</h2>
              <p className="text-green-700 mb-4">
                Send this link to your client ({formData?.clientName || 'Client'}) for them to sign:
              </p>

              <div className="bg-white rounded-md border border-gray-300 p-2 mb-4 relative">
                <input
                  type="text"
                  readOnly
                  value={signingUrl}
                  className="w-full p-2 pr-24 text-gray-700 focus:outline-none"
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button
                  onClick={() => navigator.clipboard.writeText(signingUrl)}
                  className="absolute right-2 top-2 bg-gray-900 hover:bg-black text-white px-3 py-2 rounded-md text-sm transition-colors duration-150"
                >
                  Copy Link
                </button>
              </div>
            </div>
          </div>
        )}

        {!loading && !success && project && (
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-900">Contract Details</h2>
              <p className="text-gray-600 mt-1">
                Complete all fields to create your contract
              </p>
            </div>
            <div className="p-6">
              <div className="survey-container surveyjs-theme-black">
                <Survey model={survey.current} />
              </div>

              {!formData && !providerSignature && (
                <div className="mt-4 text-center text-sm text-gray-500">
                  Complete the form and add your signature to generate the client signing link.
                </div>
              )}

              <button
                type="button"
                className={`w-full mt-6 px-6 py-3 text-lg font-semibold text-white rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all duration-150 ease-in-out flex items-center justify-center 
                            ${generatingLink ? 'bg-gray-400 cursor-not-allowed' : 'bg-gray-900 hover:bg-black focus:ring-gray-900'}
                            ${!providerSignature ? 'bg-gray-300 cursor-not-allowed opacity-70' : ''}`}
                disabled={generatingLink || !providerSignature}
                onClick={() => {
                  if (!providerSignature) {
                    setError("Please add your signature before generating the contract.");
                    return;
                  }
                  // Get form data directly from the survey model
                  const formData = survey.current.data;
                  setFormData(formData);
                  // Call handleGenerateLink directly instead of using the SurveyJS complete button
                  handleGenerateLink(formData);
                }}
              >
                {generatingLink ? (
                  <>
                    <Spinner size="h-5 w-5" />
                    <span className="ml-3">GENERATING LINK...</span>
                  </>
                ) : (
                  'Generate & Send Link'
                )}
              </button>
            </div>
          </div>
        )}

        {!loading && !project && !error && (
          <div className="bg-white rounded-lg shadow-md p-8 text-center">
            <svg className="w-12 h-12 text-gray-400 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-gray-600">Project data could not be loaded.</p>
          </div>
        )}
      </div>

      {/* Add some custom CSS for the complete button */}
      <style>{`
        /* Aggressive hiding of the SurveyJS complete button */
        .sv_complete_btn,
        .sv_main .sv_container .sv_body .sv_complete_btn,
        .sv_main .sv_container .sv_complete_btn,
        button.sv_complete_btn,
        .sv_main button.sv_complete_btn {
          display: none !important;
          visibility: hidden !important;
          opacity: 0 !important;
          position: absolute !important;
          pointer-events: none !important;
          height: 0 !important;
          width: 0 !important;
          overflow: hidden !important;
        }
        
        .signature-section {
          max-width: 600px;
          margin: 0 auto;
        }
        
        .survey-container {
          /* Prevent the survey from having its own scrollbar */
          overflow: visible !important;
        }
        
        .survey-container .sv_body {
          overflow: visible !important;
        }
        
        .survey-container .sv_body .sv_p_root {
          overflow: visible !important;
        }
        
        /* Override SurveyJS responsive styles that might cause scrolling */
        .sv_main .sv_container {
          overflow: visible !important;
        }
        
        .sv_main .sv_body {
          overflow: visible !important;
        }
        
        /* Make sure the container doesn't have a fixed height */
        .sv_main, .sv_body {
          height: auto !important;
        }

        /* Style improvements for SurveyJS */
        .sv_main .sv_container .sv_body .sv_p_root .sv_q_title {
          font-size: 16px;
          font-weight: 500;
          color: #374151;
        }
        .sv_main .sv_container .sv_body .sv_p_root .sv_q {
          padding: 16px;
          margin-bottom: 16px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          background-color: #f9fafb;
        }
        .sv_main .sv_container .sv_body .sv_p_root input[type="text"],
        .sv_main .sv_container .sv_body .sv_p_root select,
        .sv_main .sv_container .sv_body .sv_p_root textarea {
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          width: 100%;
        }
        .sv_main .sv_container .sv_body .sv_p_root textarea {
          min-height: 120px;
        }
        .sv_main .sv_container .sv_complete_btn {
          background-color: #111827 !important;
          border: none !important;
          border-radius: 6px !important;
          padding: 12px 24px !important;
          font-weight: 500 !important;
        }
        .sv_main .sv_container .sv_complete_btn:hover {
          background-color: #000000 !important;
        }
      `}</style>
    </div>
  );
};

export default ContractFormBuilder; 