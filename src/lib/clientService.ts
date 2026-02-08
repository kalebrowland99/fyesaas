import { supabase } from './supabase';
import { Client, ClientFormData } from '../types/client';

export async function getClients(): Promise<{ data: Client[] | null, error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('Session error:', sessionError);
      return { data: null, error: sessionError };
    }
    
    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { data: null, error: authError };
    }
    
    // Only fetch clients for the authenticated user
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('user_id', sessionData.session.user.id)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error fetching clients:', error);
    }
    
    return { data, error };
  } catch (error) {
    console.error('Error fetching clients:', error);
    return { data: null, error };
  }
}

export async function getClientById(id: string): Promise<{ data: Client | null, error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('Session error:', sessionError);
      return { data: null, error: sessionError };
    }
    
    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { data: null, error: authError };
    }
    
    // Only fetch a client that belongs to the authenticated user
    const { data, error } = await supabase
      .from('clients')
      .select('*')
      .eq('id', id)
      .eq('user_id', sessionData.session.user.id)
      .single();
    
    if (error) {
      console.error('Error fetching client by ID:', error);
    }
    
    return { data, error };
  } catch (error) {
    console.error('Error fetching client by ID:', error);
    return { data: null, error };
  }
}

export async function createClient(clientData: ClientFormData): Promise<{ data: any, error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('Session error:', sessionError);
      return { data: null, error: sessionError };
    }
    
    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { data: null, error: authError };
    }
    
    // Add the user_id to the client data
    const dataWithUserId = {
      ...clientData,
      user_id: sessionData.session.user.id
    };
    
    // Now insert with the user_id included
    const { data, error } = await supabase
      .from('clients')
      .insert([dataWithUserId])
      .select();
    
    if (error) {
      console.error('Error inserting client:', error);
    } else {
      console.log('Successfully created client:', data);
    }
    
    return { data, error };
  } catch (error) {
    console.error('Error creating client:', error);
    return { data: null, error };
  }
}

export async function updateClient(id: string, clientData: Partial<ClientFormData>): Promise<{ data: any, error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('Session error:', sessionError);
      return { data: null, error: sessionError };
    }
    
    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { data: null, error: authError };
    }
    
    // Include user_id in the match criteria to ensure RLS is satisfied
    const { data, error } = await supabase
      .from('clients')
      .update(clientData)
      .eq('id', id)
      .eq('user_id', sessionData.session.user.id)
      .select();
    
    if (error) {
      console.error('Error updating client:', error);
    }
    
    return { data, error };
  } catch (error) {
    console.error('Error updating client:', error);
    return { data: null, error };
  }
}

export async function deleteClient(id: string): Promise<{ data: any, error: any }> {
  try {
    // Get the current user's ID
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.error('Session error:', sessionError);
      return { data: null, error: sessionError };
    }
    
    if (!sessionData.session?.user?.id) {
      const authError = new Error('No authenticated user found. Please sign in again.');
      console.error('Auth error:', authError);
      return { data: null, error: authError };
    }
    
    // Include user_id in the match criteria to ensure RLS is satisfied
    const { data, error } = await supabase
      .from('clients')
      .delete()
      .eq('id', id)
      .eq('user_id', sessionData.session.user.id);
    
    if (error) {
      console.error('Error deleting client:', error);
    }
    
    return { data, error };
  } catch (error) {
    console.error('Error deleting client:', error);
    return { data: null, error };
  }
}

export async function fixClientsTable(): Promise<{ success: boolean, message: string }> {
  try {
    // Read the fix SQL script from our migration file and execute it
    const { error } = await supabase.rpc('exec_sql', { 
      query: `
        -- If the table exists, check for required columns and add them if missing
        DO $$ 
        BEGIN
          IF NOT EXISTS (SELECT FROM information_schema.columns 
                         WHERE table_name = 'clients' AND column_name = 'full_name') THEN
            ALTER TABLE clients ADD COLUMN full_name TEXT NOT NULL DEFAULT '';
          END IF;
          
          IF NOT EXISTS (SELECT FROM information_schema.columns 
                        WHERE table_name = 'clients' AND column_name = 'email') THEN
            ALTER TABLE clients ADD COLUMN email TEXT NOT NULL DEFAULT '';
          END IF;
        END
        $$;
      `
    });

    if (error) {
      console.error('Error fixing clients table:', error);
      return { 
        success: false, 
        message: `Failed to fix clients table: ${error.message}` 
      };
    }

    return { 
      success: true, 
      message: 'Clients table fixed successfully' 
    };
  } catch (error: any) {
    console.error('Error in fixClientsTable:', error);
    return { 
      success: false, 
      message: `Error fixing clients table: ${error.message}` 
    };
  }
} 