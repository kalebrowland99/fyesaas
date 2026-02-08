// This file would be typically deployed as a serverless function
// For Next.js, this could be in pages/api/setup-form-submissions.js
// For Express, this would be an endpoint in your server
import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with environment variables
// In a real environment, these would be securely accessed
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseServiceKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

// Create Supabase client with service role key for admin-level operations
const supabase = createClient(supabaseUrl, supabaseServiceKey);

export async function POST(request) {
  try {
    // SQL to create the form_submissions table
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS form_submissions (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
        submission_data JSONB NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        created_by UUID REFERENCES auth.users(id)
      );

      -- Enable Row Level Security
      ALTER TABLE form_submissions ENABLE ROW LEVEL SECURITY;

      -- Policies for form_submissions
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT FROM pg_policies 
          WHERE tablename = 'form_submissions' AND policyname = 'Users can view their own form submissions'
        ) THEN
          CREATE POLICY "Users can view their own form submissions" 
            ON form_submissions FOR SELECT 
            USING (auth.uid() = created_by);
        END IF;
        
        IF NOT EXISTS (
          SELECT FROM pg_policies 
          WHERE tablename = 'form_submissions' AND policyname = 'Users can insert form submissions'
        ) THEN
          CREATE POLICY "Users can insert form submissions" 
            ON form_submissions FOR INSERT 
            WITH CHECK (true);
        END IF;
        
        IF NOT EXISTS (
          SELECT FROM pg_policies 
          WHERE tablename = 'form_submissions' AND policyname = 'Form owners can view submissions'
        ) THEN
          CREATE POLICY "Form owners can view submissions" 
            ON form_submissions FOR SELECT 
            USING (
              auth.uid() IN (
                SELECT created_by FROM forms WHERE id = form_submissions.form_id
              )
            );
        END IF;
      END $$;
    `;

    // Execute the SQL using Supabase's rpc function
    const { error: rpcError } = await supabase.rpc('exec_sql', { query: createTableSQL });

    if (rpcError) {
      console.error('Error setting up form_submissions table via RPC:', rpcError);
      
      // Try direct SQL execution if available
      const { error: directError } = await supabase.from('form_submissions').select('id').limit(1);
      
      if (directError && directError.code === '42P01') {
        // Table doesn't exist and we couldn't create it
        console.error('Form submissions table does not exist and could not be created');
        return new Response(JSON.stringify({ 
          error: 'Table setup failed', 
          message: 'Could not create the form_submissions table' 
        }), { 
          status: 500,
          headers: { 'Content-Type': 'application/json' }
        });
      }
    }

    // Verify the table exists after setup attempt
    const { error: verifyError } = await supabase.from('form_submissions').select('id').limit(1);
    
    if (verifyError && verifyError.code === '42P01') {
      // Table still doesn't exist after our setup attempt
      return new Response(JSON.stringify({ 
        error: 'Table verification failed',
        message: 'The form_submissions table was not created successfully'
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    
    // Success response
    return new Response(JSON.stringify({ 
      success: true,
      message: 'form_submissions table is set up and ready to use'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (error) {
    console.error('Error in form_submissions setup endpoint:', error);
    
    return new Response(JSON.stringify({ 
      error: 'Server error',
      message: error.message || 'An unexpected error occurred during setup'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
} 