import { supabase } from './supabase';
import { getProjectById } from './projectService';
import { getClientById } from './clientService';

interface CreateStripeSessionResponse {
  url: string | null;
  session_id?: string;
  error?: any;
}

/**
 * Creates a Stripe Checkout session for invoice creation
 * @param projectId The ID of the project to create an invoice for
 */
export async function createStripeInvoiceSession(projectId: string): Promise<CreateStripeSessionResponse> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('Session error:', sessionError);
      return { url: null, error: sessionError };
    }
    
    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { url: null, error: authError };
    }
    
    const userId = sessionData.session.user.id;
    
    // Get project details
    const { data: project, error: projectError } = await getProjectById(projectId);
    
    if (projectError || !project) {
      console.error('Error getting project:', projectError);
      return { url: null, error: projectError || new Error('Project not found') };
    }
    
    // Get client details from the first participant if available
    let clientEmail = '';
    let clientName = '';
    
    if (project.client_name) {
      clientName = project.client_name;
      
      // Try to fetch client email from the database
      // Check if project has a client_id property before accessing it
      if (project && 'client_id' in project && project.client_id) {
        const { data: client } = await getClientById(project.client_id as string);
        if (client && client.email) {
          clientEmail = client.email;
        }
      }
    }
    
    // Call the Stripe API through our Supabase function
    const { data, error } = await supabase.functions.invoke('create-stripe-invoice', {
      body: {
        projectId,
        projectName: project.project_name,
        clientName,
        clientEmail,
        userId,
        // Include success and cancel URLs
        successUrl: `${window.location.origin}/projects/${projectId}?invoice_success=true`,
        cancelUrl: `${window.location.origin}/projects/${projectId}?invoice_canceled=true`
      }
    });
    
    if (error) {
      console.error('Error creating Stripe session:', error);
      return { url: null, error };
    }
    
    // Create a record of the invoice creation attempt
    await createInvoiceRecord({
      project_id: projectId,
      status: 'pending',
      stripe_session_id: data.session_id,
      user_id: userId
    });
    
    return { 
      url: data.url,
      session_id: data.session_id
    };
  } catch (error) {
    console.error('Error in createStripeInvoiceSession:', error);
    return { url: null, error };
  }
}

interface InvoiceRecord {
  project_id: string;
  status: 'pending' | 'completed' | 'failed' | 'canceled';
  stripe_session_id: string;
  stripe_invoice_id?: string;
  stripe_payment_id?: string;
  amount?: number;
  user_id: string;
  invoice_url?: string;
  pdf_url?: string;
}

/**
 * Creates or updates an invoice record in the database
 */
async function createInvoiceRecord(invoiceData: InvoiceRecord): Promise<{ success: boolean, error?: any }> {
  try {
    const { error } = await supabase
      .from('invoices')
      .insert([invoiceData]);
    
    if (error) {
      console.error('Error creating invoice record:', error);
      return { success: false, error };
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error in createInvoiceRecord:', error);
    return { success: false, error };
  }
}

/**
 * Updates a project's stage based on invoice status
 */
export async function updateProjectStageFromInvoice(
  projectId: string, 
  invoiceStatus: string
): Promise<{ success: boolean, error?: any }> {
  try {
    let newStage: string;
    
    // Map invoice status to project stage
    switch (invoiceStatus) {
      case 'paid':
        newStage = 'RETAINER PAID';
        break;
      case 'open':
        newStage = 'PROPOSAL SENT';
        break;
      case 'void':
        // Keep the current stage
        return { success: true };
      default:
        newStage = 'PROPOSAL SENT';
    }
    
    // Update the project stage
    const { error } = await supabase
      .from('projects')
      .update({ stage: newStage })
      .eq('id', projectId);
    
    if (error) {
      console.error('Error updating project stage:', error);
      return { success: false, error };
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error in updateProjectStageFromInvoice:', error);
    return { success: false, error };
  }
}

/**
 * Updates an invoice record when a webhook is received from Stripe
 */
export async function handleStripeWebhook(
  event: any
): Promise<{ success: boolean, error?: any }> {
  try {
    const session = event.data.object;
    
    // Find the invoice record with this session ID
    const { data: invoices, error } = await supabase
      .from('invoices')
      .select('*')
      .eq('stripe_session_id', session.id)
      .limit(1);
    
    if (error || !invoices || invoices.length === 0) {
      console.error('Error finding invoice record:', error);
      return { success: false, error: error || new Error('Invoice not found') };
    }
    
    const invoice = invoices[0];
    const projectId = invoice.project_id;
    
    // Update the invoice record based on the event type
    let updateData: Partial<InvoiceRecord> = {};
    let invoiceStatus = 'pending';
    
    switch (event.type) {
      case 'checkout.session.completed':
        updateData = {
          status: 'completed',
          stripe_payment_id: session.payment_intent,
          amount: session.amount_total / 100, // Convert from cents
          invoice_url: session.invoice_url,
          pdf_url: session.invoice_pdf
        };
        invoiceStatus = 'paid';
        break;
      
      case 'invoice.paid':
        updateData = {
          status: 'completed',
          stripe_invoice_id: session.id,
          amount: session.amount_paid / 100,
          invoice_url: session.hosted_invoice_url,
          pdf_url: session.invoice_pdf
        };
        invoiceStatus = 'paid';
        break;
        
      case 'invoice.payment_failed':
        updateData = {
          status: 'failed',
          stripe_invoice_id: session.id
        };
        invoiceStatus = 'open';
        break;
        
      case 'checkout.session.expired':
        updateData = {
          status: 'canceled'
        };
        invoiceStatus = 'void';
        break;
    }
    
    // Update the invoice record
    const { error: updateError } = await supabase
      .from('invoices')
      .update(updateData)
      .eq('id', invoice.id);
    
    if (updateError) {
      console.error('Error updating invoice record:', updateError);
      return { success: false, error: updateError };
    }
    
    // Update the project stage based on the invoice status
    await updateProjectStageFromInvoice(projectId, invoiceStatus);
    
    // Send an email notification if the invoice was paid
    if (event.type === 'invoice.paid' || event.type === 'checkout.session.completed') {
      // This would typically be handled by a separate serverless function
      // For now, we'll just log the event
      console.log('Invoice paid - sending email notification');
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error in handleStripeWebhook:', error);
    return { success: false, error };
  }
} 