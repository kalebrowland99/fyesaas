import { supabase } from '../lib/supabase';

export async function setupTables() {
  try {
    // Create forms table if it doesn't exist
    await supabase.rpc('exec_sql', { 
      query: `
        CREATE TABLE IF NOT EXISTS forms (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          name TEXT NOT NULL,
          json_data TEXT NOT NULL,
          user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE,
          is_published BOOLEAN DEFAULT FALSE,
          form_type TEXT
        );

        -- Add form_type column if it doesn't exist
        DO $$ 
        BEGIN
          IF NOT EXISTS (SELECT FROM information_schema.columns 
                         WHERE table_name = 'forms' AND column_name = 'form_type') THEN
            ALTER TABLE forms ADD COLUMN form_type TEXT;
          END IF;
        END
        $$;
      `
    });
    
    return { success: true, message: 'Tables set up successfully' };
  } catch (error) {
    console.error('Error setting up forms table:', error);
    return { 
      success: false, 
      message: error instanceof Error ? error.message : 'Unknown error setting up database'
    };
  }
}

export async function fixFormsSchema() {
  try {
    // Add the form_type column if it doesn't exist
    await supabase.rpc('exec_sql', { 
      query: `
        -- Add form_type column if it doesn't exist
        DO $$ 
        BEGIN
          IF NOT EXISTS (SELECT FROM information_schema.columns 
                         WHERE table_name = 'forms' AND column_name = 'form_type') THEN
            ALTER TABLE forms ADD COLUMN form_type TEXT;
          END IF;
        END
        $$;
      `
    });
    
    return { success: true, message: 'Form schema fixed successfully' };
  } catch (error) {
    console.error('Error fixing forms schema:', error);
    return { 
      success: false, 
      message: error instanceof Error ? error.message : 'Unknown error fixing database schema'
    };
  }
} 