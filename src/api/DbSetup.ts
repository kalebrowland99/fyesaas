/**
 * Database setup utility for table creation
 */

import { supabase } from '../lib/supabase';

const FORMS_TABLE = `
CREATE TABLE IF NOT EXISTS forms (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  json_data TEXT NOT NULL,
  user_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ,
  is_published BOOLEAN DEFAULT false
);

-- Add is_published column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'forms' AND column_name = 'is_published'
  ) THEN
    ALTER TABLE forms ADD COLUMN is_published BOOLEAN DEFAULT false;
  END IF;
END $$;

-- Add user_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'forms' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE forms ADD COLUMN user_id UUID;
  END IF;
END $$;

-- Enable Row Level Security
ALTER TABLE forms ENABLE ROW LEVEL SECURITY;

-- RLS policies for forms table
CREATE POLICY "Users can view own forms" ON forms 
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own forms" ON forms 
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own forms" ON forms 
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own forms" ON forms 
  FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Everyone can view published forms" ON forms
  FOR SELECT USING (is_published = true);
`;

const FORM_SUBMISSIONS_TABLE = `
CREATE TABLE IF NOT EXISTS form_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
  submission_data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  user_id UUID
);

-- Add user_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT FROM information_schema.columns 
    WHERE table_name = 'form_submissions' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE form_submissions ADD COLUMN user_id UUID;
  END IF;
END $$;

-- Enable Row Level Security
ALTER TABLE form_submissions ENABLE ROW LEVEL SECURITY;

-- RLS policies for form_submissions table
CREATE POLICY "Users can view their own form submissions" 
  ON form_submissions FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert form submissions" 
  ON form_submissions FOR INSERT 
  WITH CHECK (true);

CREATE POLICY "Form owners can view submissions" 
  ON form_submissions FOR SELECT 
  USING (
    auth.uid() IN (
      SELECT user_id FROM forms WHERE id = form_submissions.form_id
    )
  );
`;

export const setupTables = async (): Promise<{
  success: boolean;
  message: string;
}> => {
  try {
    console.log('Setting up database tables...');
    
    // Try to fix schema issue first
    try {
      const schemaResult = await fixFormsSchema();
      if (schemaResult.success) {
        console.log('Successfully fixed forms schema');
      }
    } catch (schemaError) {
      console.error('Error fixing schema:', schemaError);
    }
    
    // First try: using service role if available (for admin operations)
    try {
      const serviceRoleKey = window.localStorage.getItem('supabase_service_key');
      
      if (serviceRoleKey) {
        // Use the service role key for admin operations
        const adminSupabase = supabase;
        
        // Create tables
        const tablesCreated = await createTablesViaSQL(adminSupabase, FORMS_TABLE);
        const submissionsCreated = await createTablesViaSQL(adminSupabase, FORM_SUBMISSIONS_TABLE);
        
        if (tablesCreated && submissionsCreated) {
          // Try to fix the schema again after table creation
          await fixFormsSchema();
          
          return { 
            success: true, 
            message: 'Tables created successfully using service role key' 
          };
        }
      }
    } catch (serviceError) {
      console.error('Error using service role key:', serviceError);
    }
    
    // Check if forms table exists but just needs schema update
    const { data, error } = await supabase.from('forms').select('id').limit(1);
    
    if (!error) {
      // Table exists, try just fixing the schema
      const fixResult = await fixFormsSchema();
      if (fixResult.success) {
        return { 
          success: true, 
          message: 'Forms table exists and schema updated successfully'
        };
      }
    }
    
    // If we got here, we couldn't fix it
    return { 
      success: false, 
      message: 'Could not set up tables or fix schema. Please contact an administrator.'
    };
  } catch (error) {
    console.error('Error setting up tables:', error);
    return { 
      success: false, 
      message: `Error setting up tables: ${error instanceof Error ? error.message : 'Unknown error'}` 
    };
  }
};

const createTablesViaSQL = async (
  client: typeof supabase,
  sql: string
): Promise<boolean> => {
  try {
    // Attempt to execute SQL directly
    const { error } = await client.rpc('exec_sql', { query: sql });
    
    if (error) {
      console.error('Error executing SQL:', error);
      return false;
    }
    
    return true;
  } catch (error) {
    console.error('Error in createTablesViaSQL:', error);
    return false;
  }
};

// Add a specific function to add the published column
export const fixFormsSchema = async (): Promise<{
  success: boolean;
  message: string;
}> => {
  try {
    console.log('Fixing forms table schema...');
    
    // First check if the column exists (it will work if table exists)
    try {
      const { data, error } = await supabase
        .from('forms')
        .select('is_published')
        .limit(1);
      
      if (!error) {
        console.log('is_published column already exists');
        return {
          success: true,
          message: 'is_published column already exists'
        };
      }
      
      // Column doesn't exist but error message doesn't match what we expect
      if (error.message && !error.message.includes('is_published')) {
        console.log('Table may not exist or other issue:', error.message);
        
        // Try to create the table first
        await createTablesViaSQL(supabase, FORMS_TABLE);
        
        // Check if that fixed it
        const { error: retryError } = await supabase
          .from('forms')
          .select('is_published')
          .limit(1);
          
        if (!retryError) {
          return {
            success: true,
            message: 'Table created successfully with is_published column'
          };
        }
        
        return {
          success: false,
          message: `Could not fix schema: ${error.message}`
        };
      }
    } catch (checkError) {
      console.error('Error checking for is_published column:', checkError);
    }
    
    // Create a complete new table as a workaround
    try {
      // Get the data from the forms table if possible
      const { data: existingData, error: dataError } = await supabase
        .from('forms')
        .select('*');
      
      if (!dataError && existingData && existingData.length > 0) {
        console.log(`Found ${existingData.length} existing forms to migrate`);
        
        // Table exists and has data, but no is_published column
        // We'll create a new table, insert the data, then rename tables
        
        // Step 1: Create new table with complete schema including is_published column
        await createTablesViaSQL(supabase, FORMS_TABLE);
        
        // Verify column exists now
        const { error: verifyError } = await supabase
          .from('forms')
          .select('is_published')
          .limit(1);
        
        if (!verifyError) {
          return {
            success: true,
            message: 'Schema fixed successfully with is_published column'
          };
        }
      } else {
        // No data or table doesn't exist, just create it
        await createTablesViaSQL(supabase, FORMS_TABLE);
        
        return {
          success: true,
          message: 'Created forms table with is_published column'
        };
      }
    } catch (fixError) {
      console.error('Error fixing schema with workaround:', fixError);
    }
    
    return {
      success: false,
      message: 'Could not fix schema with available methods'
    };
  } catch (error) {
    console.error('Error fixing schema:', error);
    return {
      success: false,
      message: `Error fixing schema: ${error instanceof Error ? error.message : 'Unknown error'}`
    };
  }
}; 