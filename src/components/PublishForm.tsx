import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { logError } from '../utils/errorLogger';
import { setupTables } from '../api/DbSetup';

interface PublishFormProps {
  formId?: string;
  formData: string;
  formName: string;
  onSuccess: (id: string) => void;
  onError: (message: string) => void;
}

/**
 * A dedicated component for handling form publishing functionality
 */
export const publishForm = async ({
  formId,
  formData,
  formName,
  onSuccess,
  onError
}: PublishFormProps) => {
  try {
    console.log('Publishing form', { formId, formName });
    
    // Get the current user ID
    const { data: userData, error: userError } = await supabase.auth.getUser();
    
    if (userError) {
      console.error('Error getting current user:', userError);
      onError('Authentication error. Please try signing in again.');
      return;
    }
    
    const userId = userData?.user?.id;
    if (!userId) {
      onError('You must be signed in to publish a form. Please sign in and try again.');
      return;
    }
    
    // Ensure database tables are set up before proceeding
    try {
      console.log('Verifying database setup before publishing...');
      const setupResult = await setupTables();
      
      if (!setupResult.success) {
        console.error('Database setup issue:', setupResult.message);
        onError(`Database not ready: ${setupResult.message}`);
        return;
      }
    } catch (setupError) {
      console.error('Error setting up database:', setupError);
      onError('Database setup failed. Please try again or contact support.');
      return;
    }
    
    // Check if we're updating an existing form or creating a new one
    if (formId) {
      // Update existing form
      const { error } = await supabase
        .from('forms')
        .update({
          name: formName,
          json_data: formData,
          updated_at: new Date(),
          is_published: true
        })
        .eq('id', formId);
        
      if (error) {
        console.error('Error updating form:', error);
        onError(`Error updating form: ${error.message}`);
        await logError(error, 'database', 'high', {
          action: 'formUpdate',
          formId,
          userId
        });
        return;
      }
      
      // Update was successful
      onSuccess(formId);
    } else {
      // Create new form
      const { data, error } = await supabase
        .from('forms')
        .insert({
          name: formName,
          json_data: formData,
          user_id: userId,
          is_published: true,
          updated_at: new Date()
        })
        .select('id');
        
      if (error) {
        console.error('Error creating form:', error);
        onError(`Error creating form: ${error.message}`);
        await logError(error, 'database', 'high', {
          action: 'formCreate',
          userId
        });
        return;
      }
      
      if (!data || data.length === 0) {
        console.error('No data returned after form creation');
        onError('Error creating form: No data returned from database.');
        await logError(new Error('No data returned from form creation'), 'database', 'high', {
          action: 'formCreate',
          userId
        });
        return;
      }
      
      // Creation was successful
      onSuccess(data[0].id);
    }
  } catch (error) {
    console.error('Unexpected error during form publishing:', error);
    onError(`Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    await logError(error, 'client', 'high', {
      action: 'formPublish',
      formId: formId || 'new'
    });
  }
}; 