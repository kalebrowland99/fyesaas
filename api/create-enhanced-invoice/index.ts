import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "@supabase/supabase-js";
import Stripe from "stripe";

declare const Deno: {
  env: {
    get(key: string): string | undefined;
  }
};

export const config = {
  runtime: 'edge', // this is a pre-requisite
};

console.log("Create Enhanced Invoice Edge Function initialized");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS"
};

const sendError = (status: number, message: string, type: string = 'server_error') => {
  return new Response(
    JSON.stringify({ error: message, type }),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    }
  );
};

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return sendError(401, 'Unauthorized', 'auth_error');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');

    if (!supabaseUrl || !supabaseServiceKey || !stripeSecretKey) {
      return sendError(500, 'Missing environment variables', 'config_error');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    const stripe = new Stripe(stripeSecretKey, {
      apiVersion: '2023-10-16'
    });

    const { invoiceId } = await req.json();

    if (!invoiceId) {
      return sendError(400, 'Missing invoiceId', 'validation_error');
    }

    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select('*')
      .eq('id', invoiceId)
      .single();

    if (invoiceError || !invoice) {
      return sendError(404, 'Invoice not found', 'not_found');
    }

    const { data: stripeInvoice, error: stripeError } = await stripe.invoices.retrieve(invoice.stripe_invoice_id);

    if (stripeError) {
      return sendError(500, 'Error retrieving Stripe invoice', 'stripe_error');
    }

    const enhancedInvoice = {
      ...invoice,
      stripe_data: stripeInvoice
    };

    const { error: updateError } = await supabase
      .from('invoices')
      .update({ enhanced_data: enhancedInvoice })
      .eq('id', invoiceId);

    if (updateError) {
      return sendError(500, 'Error updating invoice', 'database_error');
    }

    return new Response(
      JSON.stringify({ success: true, data: enhancedInvoice }),
      {
        headers: {
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      }
    );

  } catch (error) {
    console.error('Error in create-enhanced-invoice:', error);
    return sendError(500, 'Internal server error', 'server_error');
  }
}); 