import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import SignatureInput from './SignatureInput';
import jsPDF from 'jspdf';
import { recordProjectEvent } from '../../lib/activityService';
import Spinner from '../common/Spinner';
// Remove SurveyJS imports
// import { Model } from 'survey-core'; 
// import { Survey } from 'survey-react-ui';
// import 'survey-core/defaultV2.min.css'; 

// Update interface to expect previewPdfUrl and remove contractContent
interface ContractSignData {
  contractId: string;
  contractTitle: string;
  // contractContent: string; // Removed
  providerSignature: any | null;
  clientName: string;
  projectId: string;
  signatureRequestId: string;
  previewPdfUrl: string | null; // Added back
}

// SignatureRequest interface might not be needed if all data comes from function
// interface SignatureRequest { ... }

// Function to generate PDF including both signatures
async function generateFinalContractPDF(contractData: any) {
  const doc = new jsPDF();
  let surveyData: any = {}; // Use 'any' type to satisfy TS
  let answers: any = {};    // Use 'any' type here too
  try {
    surveyData = JSON.parse(contractData.content);
    // Ensure the nested data property exists and is an object
    if (typeof surveyData.data === 'object' && surveyData.data !== null) {
      answers = surveyData.data;
    }
  } catch (e) {
    console.error("Error parsing contract content in PDF generation:", e);
    // Handle error - maybe add a note to the PDF
  }

  const providerSignature = contractData.signatures?.provider?.signature_data;
  const clientSignature = contractData.signatures?.client?.signature_data;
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
  doc.text(contractData.title || answers.contractTitle || 'Contract Agreement', margin, 40);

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

  if (providerSignature) {
    try {
      // Position the signature image properly
      doc.addImage(providerSignature, 'PNG', margin, yPos + 5, signatureBoxWidth * 0.8, 25);
    } catch (e) {
      console.error("Error adding provider image:", e);
      doc.text("[Signature Image Error]", margin, yPos + 15);
    }
  } else {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.text("[Not Signed]", margin, yPos + 30);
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

  if (clientSignature) {
    try {
      // Position the signature image properly
      doc.addImage(clientSignature, 'PNG', clientSigX, yPos + 5, signatureBoxWidth * 0.8, 25);
    } catch (e) {
      console.error("Error adding client image:", e);
      doc.text("[Signature Image Error]", clientSigX, yPos + 15);
    }
  } else {
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    doc.text("[Not Signed]", clientSigX, yPos + 30);
  }

  // Client name and date under signature
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(answers.clientName || 'Client', clientSigX, yPos + 35); // REDUCED FROM 45
  doc.text(`Date: ${currentDate}`, clientSigX, yPos + 40); // REDUCED FROM 50

  // Remove footer - as requested by the user
  // No longer adding "Generated by GummyBook Contract System" text

  return doc.output('blob');
}

const ClientContractSignPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [fetchedData, setFetchedData] = useState<ContractSignData | null>(null);
  const [clientSignature, setClientSignature] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [finalPdfUrl, setFinalPdfUrl] = useState<string | null>(null);
  // Remove SurveyJS model state
  // const [surveyModel, setSurveyModel] = useState<Model | null>(null); 

  useEffect(() => {
    const fetchDataViaFunction = async () => {
      if (!token) {
        setError('Invalid signing link: No token provided.');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      setFetchedData(null);
      // setSurveyModel(null); // Removed

      try {
        console.log("Invoking Edge Function get-contract-details-for-signing...");
        const { data, error: functionError } = await supabase.functions.invoke(
          'get-contract-details-for-signing',
          { body: { token } }
        );

        if (functionError) {
          console.error('Edge Function Error:', functionError);
          let specificErrorMessage = 'Failed to load contract details.'; // Default message
          let statusCode = functionError.context?.status; // Get status code
          console.log("Detected Function Error Status Code:", statusCode); // Log status code

          // --- Explicit check for 410 (Already Signed) --- 
          if (statusCode === 410) {
            specificErrorMessage = 'This contract has already been signed.';
          }
          // --- End 410 Check ---
          else if (functionError instanceof Error && functionError.message.includes('Function not found')) {
            specificErrorMessage = 'Error: Signing service endpoint not found.';
          } else {
            // Try to parse the error message ONLY if it's not 410
            try {
              const responseText = functionError.context?.responseText;
              console.log("Raw error response text:", responseText);
              if (responseText) {
                const parsedError = JSON.parse(responseText);
                console.log("Parsed error response:", parsedError);
                if (parsedError && parsedError.error) {
                  specificErrorMessage = parsedError.error;
                }
              } else {
                console.log("No response text found in error context.");
              }
            } catch (parseError) {
              console.error("Failed to parse error response JSON:", parseError);
            }
          }

          console.log(`Setting error state. Status: ${statusCode}, Message: ${specificErrorMessage}`);
          setError(specificErrorMessage);
          setLoading(false);
          return;
        }

        console.log("Edge Function returned data:", data);
        const contractSignData = data as ContractSignData;

        // **Crucial Check:** Verify the preview PDF URL exists in the response
        if (!contractSignData?.previewPdfUrl) {
          console.error("Preview PDF URL missing from Edge Function response.");
          setError("Contract preview is not available. Please contact the sender.");
          setFetchedData(null); // Ensure no partial render
        } else {
          setFetchedData(contractSignData);
        }

        // Remove SurveyJS model creation logic
        // if (contractSignData?.contractContent) { ... } 

      } catch (err) {
        // Catch unexpected errors during the invoke call itself
        console.error("Unexpected error invoking edge function:", err);
        setError('An unexpected error occurred while loading contract data.');
      } finally {
        setLoading(false);
      }
    };

    fetchDataViaFunction();
  }, [token]);

  const handleClientSign = async () => {
    const currentToken = token;
    if (!clientSignature || !fetchedData || !currentToken || isSubmitting) {
      setError('Please provide your signature. Contract data or token might be missing.');
      return;
    }

    // Basic check: Ensure signature is not empty/default
    if (!clientSignature.startsWith('data:image/')) {
      setError('Invalid signature format. Please sign again.');
      return; // Prevent sending non-image data
    }

    setIsSubmitting(true);
    setError(null);

    try {
      // Step 1 (was 2): Fetch content via Edge Function
      console.log("Client: Fetching full contract content via Edge Function...");
      const { data: contentData, error: functionError } = await supabase.functions.invoke(
        'get-contract-content',
        { body: { token: currentToken } }
      );
      if (functionError || !contentData?.content) {
        let errMsg = 'Could not retrieve contract content to generate final PDF.';
        if (functionError) {
          try {
            const parsedError = JSON.parse(functionError.context?.responseText || '{}');
            if (parsedError.error) { errMsg = parsedError.error; }
          } catch (e) { /* Ignore parsing error */ }
        }
        throw new Error(errMsg);
      }
      console.log("Client: Full contract content fetched.");
      const contractContent = contentData.content;

      // Step 2 (was 3): Prepare signatures object (only needed locally for PDF generation now)
      // We need the current time here, even though the function also calculates it.
      const nowForPdf = new Date().toISOString();
      const signaturesForPdf = {
        provider: fetchedData.providerSignature,
        client: { signed_at: nowForPdf, signature_data: clientSignature }
      };

      // Step 3 (was 4): Generate Final PDF (Client-side)
      const contractForPdf = {
        id: fetchedData.contractId,
        title: fetchedData.contractTitle,
        content: contractContent,
        signatures: signaturesForPdf,
        project_id: fetchedData.projectId,
      };
      console.log("Client: Generating final PDF...");
      const pdfBlob = await generateFinalContractPDF(contractForPdf as any);
      const timestamp = Date.now();
      const pdfFileName = `signed_contract_${fetchedData.contractId}_${timestamp}.pdf`;
      const pdfFilePath = `projects/${fetchedData.projectId}/contracts/${pdfFileName}`;
      console.log("Client: Final PDF generated.");

      // Step 4 (was 5): Upload PDF (Client-side)
      console.log("Client: Uploading final PDF:", pdfFilePath);
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('project-files')
        .upload(pdfFilePath, pdfBlob, { contentType: 'application/pdf', upsert: true });
      if (uploadError) throw new Error(`Failed to upload signed PDF: ${uploadError.message}`);
      const { data: urlData } = supabase.storage.from('project-files').getPublicUrl(pdfFilePath);
      const generatedPdfUrl = urlData?.publicUrl;
      setFinalPdfUrl(generatedPdfUrl || null);
      console.log("Client: Final PDF uploaded, URL:", generatedPdfUrl);

      // Step 5 (was 6): Call Finalize Edge Function - Pass clientSignature
      console.log("Client: Calling finalize-contract-signing Edge Function...");
      const finalizePayload = {
        token: currentToken,
        clientSignature: clientSignature,
        finalPdfUrl: generatedPdfUrl,
        pdfFileName: pdfFileName,
        pdfFilePath: pdfFilePath,
        pdfFileSize: pdfBlob.size
      };
      const { data: finalizeData, error: finalizeError } = await supabase.functions.invoke(
        'finalize-contract-signing',
        { body: finalizePayload }
      );
      if (finalizeError || !finalizeData?.success) {
        console.error("Error invoking finalize-contract-signing function or it returned failure:", finalizeError, finalizeData);
        let errMsg = 'Failed to finalize the contract signing process on the server.';
        if (finalizeError) {
          try {
            const parsedError = JSON.parse(finalizeError.context?.responseText || '{}');
            if (parsedError.error) { errMsg = parsedError.error; }
          } catch (e) { /* Ignore parsing error */ }
        } else if (finalizeData && finalizeData.error) {
          errMsg = finalizeData.error;
        }
        throw new Error(errMsg);
      }
      console.log("Client: finalize-contract-signing function successful.");

      // Step 6 (was 8): Success!
      console.log("Client: Contract signing process complete.");
      setSuccess(true);

    } catch (err: any) {
      console.error("Client: Error submitting signature:", err);
      setError(`Failed to save signature: ${err.message || 'An unknown error occurred.'}`);
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
        <Spinner size="h-12 w-12" />
        <p className="mt-4 text-lg text-gray-700">Loading contract details...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white shadow-lg rounded-lg overflow-hidden">
        <div className="bg-gray-900 text-white py-6 px-6">
          <h1 className="text-2xl font-bold text-center">
            {fetchedData?.contractTitle || 'Contract Signing'}
          </h1>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-4 m-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">Error</h3>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          </div>
        )}

        {success ? (
          <div className="p-8">
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
              <svg className="h-12 w-12 text-green-500 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <h2 className="text-xl font-bold text-green-800 mb-2">Contract Signed Successfully!</h2>
              <p className="text-green-700 mb-4">Thank you, {fetchedData?.clientName || 'Client'}. The contract provider has been notified.</p>
              {finalPdfUrl && (
                <a
                  href={finalPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center px-4 py-2 bg-gray-900 border border-transparent rounded-md font-semibold text-white hover:bg-black focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-900 transition-colors duration-150 ease-in-out"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Download Signed Contract
                </a>
              )}
            </div>
          </div>
        ) : fetchedData && fetchedData.previewPdfUrl && !error ? (
          <div className="p-6">
            <p className="text-center text-gray-600 mb-6">
              Please review the contract below and provide your signature to complete the agreement.
            </p>

            <div className="border border-gray-200 rounded-lg mb-6 overflow-hidden shadow-sm">
              <iframe
                src={fetchedData.previewPdfUrl}
                width="100%"
                height="600"
                title="Contract Preview"
                className="border-0"
              />
            </div>

            <div className="bg-gray-50 rounded-lg p-6 mb-6">
              <h3 className="font-medium text-gray-900 mb-4">Signatures</h3>

              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">Provider Signature</label>
                {fetchedData.providerSignature?.signature_data ? (
                  <div className="border border-gray-200 rounded-lg p-4 bg-white">
                    <img
                      src={fetchedData.providerSignature.signature_data}
                      alt="Provider Signature"
                      className="max-w-[250px] h-auto"
                    />
                  </div>
                ) : (
                  <div className="border border-gray-200 rounded-lg p-4 text-gray-500 bg-white">[Provider Not Signed]</div>
                )}
              </div>

              <div className="border-t border-gray-200 pt-6">
                <div className="mb-2 text-sm text-gray-600">
                  Simply type your name below to create your signature. It will update automatically as you type.
                </div>
                <SignatureInput
                  label={`Your Signature (${fetchedData.clientName})`}
                  value={clientSignature}
                  onChange={setClientSignature}
                />
              </div>
            </div>

            <button
              onClick={handleClientSign}
              disabled={isSubmitting || !clientSignature || success}
              className="w-full bg-gray-900 hover:bg-black text-white font-bold py-3 px-6 rounded-lg text-lg disabled:opacity-50 transition-colors duration-150 ease-in-out flex items-center justify-center"
            >
              {isSubmitting ? (
                <>
                  <Spinner size="h-5 w-5" />
                  <span className="ml-2">Processing Signature...</span>
                </>
              ) : success ? (
                'Successfully Signed!'
              ) : clientSignature ? (
                'Sign and Submit Contract'
              ) : (
                'Type Your Name Above to Sign'
              )}
            </button>

            <p className="text-xs text-gray-500 text-center mt-4">
              By signing, you confirm that you have read and agree to all terms outlined in this contract.
            </p>
          </div>
        ) : !error && !success ? (
          <div className="p-12 text-center">
            <Spinner size="h-10 w-10" />
            <p className="text-gray-600 mt-4">Verifying link and loading contract preview...</p>
          </div>
        ) : null}

        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex items-center justify-center">
          <p className="text-xs text-gray-500">
            Powered by GummyBook Contract System
          </p>
        </div>
      </div>
    </div>
  );
};

export default ClientContractSignPage;