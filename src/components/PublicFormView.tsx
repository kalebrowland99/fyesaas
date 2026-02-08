import { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Model } from 'survey-core';
import { Survey } from 'survey-react-ui';
import 'survey-core/survey-core.min.css';
import { supabase } from '../lib/supabase';
import Spinner from './common/Spinner';

const PublicFormView = () => {
  const { formId } = useParams();
  const [loading, setLoading] = useState(true);
  const [survey, setSurvey] = useState<Model | null>(null);
  const [formName, setFormName] = useState('');
  const [formError, setFormError] = useState('');
  const [submissionError, setSubmissionError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load custom CSS theme
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/survey-theme.css';
    document.head.appendChild(link);

    return () => {
      document.head.removeChild(link);
    };
  }, []);

  useEffect(() => {
    if (!formId) {
      setFormError('No form ID provided');
      setLoading(false);
      return;
    }

    loadFormData(formId);
  }, [formId]);

  // Handle iframe resize messaging
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Check if the message is asking for height
      if (event.data === 'getHeight' && containerRef.current) {
        // Get the height of our container
        const height = containerRef.current.offsetHeight;
        
        // Send height back to parent
        if (event.source && 'postMessage' in event.source) {
          const source = event.source as Window;
          source.postMessage({ height }, event.origin);
        }
      }
    };

    // Add event listener
    window.addEventListener('message', handleMessage);

    // Clean up
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const loadFormData = async (id: string) => {
    try {
      setLoading(true);
      
      // Load form from Supabase
      const { data, error } = await supabase
        .from('forms')
        .select('*')
        .eq('id', id)
        .eq('is_published', true)
        .single();

      if (error) {
        console.error('Error fetching form:', error);
        setFormError('This form could not be found or is no longer available.');
        setLoading(false);
        return;
      }

      if (data && data.json_data) {
        console.log('Form found:', data.name);
        const surveyJson = JSON.parse(data.json_data);
        const model = new Model(surveyJson);
        
        // Set form name
        setFormName(data.name || 'Lead Form');
        
        // Configure the survey with modern theme
        model.css = {
          root: "sv-root-modern",
          container: "sv-container-modern",
          header: "sv-header__text",
        };
        
        // Set up the survey
        setSurvey(model);
        
        // Set up survey completion callback
        model.onComplete.add((sender) => {
          saveSurveyResults(sender.data, id);
        });
        
        setLoading(false);
      } else {
        setFormError('This form could not be found or is no longer available.');
        setLoading(false);
      }
    } catch (error) {
      console.error('Error in loadFormData:', error);
      setFormError('An unexpected error occurred.');
      setLoading(false);
    }
  };

  const saveSurveyResults = async (results: any, formId: string) => {
    try {
      setSubmitting(true);
      setSubmissionError('');
      
      // Get current user (anonymous submissions will also work)
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData?.user?.id;
      
      // Add a timestamp to the results
      const resultsWithTimestamp = {
        ...results,
        submittedAt: new Date().toISOString()
      };
      
      // Store submission in Supabase
      const { error } = await supabase
        .from('form_submissions')
        .insert({
          form_id: formId,
          submission_data: resultsWithTimestamp,
          user_id: userId || null
        });
      
      if (error) {
        console.error('Error saving submission:', error);
        setSubmissionError('There was an error submitting the form. Please try again.');
        setSubmitting(false);
        return;
      }
      
      console.log('Form submitted successfully!');
      
      // Short timeout to make the submission feel more real
      setTimeout(() => {
        setSubmitting(false);
      }, 800);
      
    } catch (error) {
      console.error('Error saving submission:', error);
      setSubmissionError('There was an error submitting the form.');
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Spinner size="h-12 w-12" />
      </div>
    );
  }

  if (formError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center p-8 max-w-md">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Form Not Available</h1>
          <p className="text-gray-600 mb-6">{formError}</p>
          <a 
            href="/" 
            className="inline-block bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded shadow"
          >
            Return Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {submissionError && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative" role="alert">
            <strong className="font-bold">Error: </strong>
            <span className="block sm:inline">{submissionError}</span>
          </div>
        )}
        
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="p-6">
            {survey && (
              <Survey model={survey} />
            )}
            
            {submitting && (
              <div className="flex items-center justify-center mt-4">
                <Spinner size="h-6 w-6" />
                <span className="ml-2 text-gray-600">Submitting your response...</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicFormView; 