import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SurveyCreator, SurveyCreatorComponent } from 'survey-creator-react';
import 'survey-core/survey-core.css';
import 'survey-creator-core/survey-creator-core.css';
import { supabase } from '../lib/supabase';
import ConfettiExplosion from 'react-confetti-explosion';
import { Dialog, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { logError, formatErrorForUser } from '../utils/errorLogger';
import { checkDatabaseStatus, validateUser } from '../utils/dbHealthCheck';
import { publishForm } from './PublishForm';
import { setupTables, fixFormsSchema } from '../api/DbSetup';
import confetti from 'canvas-confetti';

// CSS to override the SurveyJS license message
const overrideStyles = `
  .svc-creator__banner {
    display: none !important;
  }
`;

const SurveyJSFormBuilder = () => {
  const navigate = useNavigate();
  const { formId } = useParams();
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState<any>(null);
  const creatorRef = useRef<SurveyCreator | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [publicUrl, setPublicUrl] = useState("");
  const [embedCode, setEmbedCode] = useState("");
  const [isExploding, setIsExploding] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showError, setShowError] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [showFixButton, setShowFixButton] = useState(false);
  const [fixingDb, setFixingDb] = useState(false);
  const [savedFormId, setSavedFormId] = useState<string | null>(null);
  const [showLinkCopied, setShowLinkCopied] = useState(false);
  const [showCodeCopied, setShowCodeCopied] = useState(false);
  const [isNewForm, setIsNewForm] = useState(false);
  const [showNameEditModal, setShowNameEditModal] = useState(false);
  const [formNameInput, setFormNameInput] = useState("");
  const [formType, setFormType] = useState<'contact' | 'lead' | 'questionnaire' | undefined>(undefined);

  // Add error timeout ref to auto-hide errors
  const errorTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Parse query parameters to check for 'new' flag and form type
  useEffect(() => {
    const queryParams = new URLSearchParams(window.location.search);
    const newParam = queryParams.get('new');
    const typeParam = queryParams.get('type') as 'contact' | 'lead' | 'questionnaire' | null;
    
    if (newParam) {
      setIsNewForm(true);
      
      // Set form type if provided
      if (typeParam === 'contact' || typeParam === 'lead' || typeParam === 'questionnaire') {
        setFormType(typeParam);
        
        // Set a default form name based on type
        if (typeParam === 'contact') {
          setFormNameInput("New Contact Form");
        } else if (typeParam === 'lead') {
          setFormNameInput("New Lead Form");
        } else if (typeParam === 'questionnaire') {
          setFormNameInput("New Client Questionnaire");
        }
      }
      
      // Clear the URL parameters without reloading the page
      const newUrl = window.location.pathname;
      window.history.replaceState(null, '', newUrl);
    }
  }, []);

  // Function to display error message with auto-hide
  const displayError = (message: string) => {
    setErrorMessage(message);
    setShowError(true);
    
    // Check if this is a schema column error
    if (message.includes('column "published" does not exist') || 
        message.includes('column forms.published does not exist') ||
        message.includes('Could not find the \'json_data\' column') ||
        message.includes('could not find column')) {
      setShowFixButton(true);
    } else {
      setShowFixButton(false);
    }
    
    // Clear any existing timeout
    if (errorTimeoutRef.current) {
      clearTimeout(errorTimeoutRef.current);
    }
    
    // Set new timeout to hide error after 5 seconds
    errorTimeoutRef.current = setTimeout(() => {
      setShowError(false);
    }, 5000);
  };

  // Get the current user ID when component initializes
  useEffect(() => {
    const fetchUser = async () => {
      try {
        const { data, error } = await supabase.auth.getUser();
        if (error) {
          console.error('Error fetching user:', error);
          displayError('Authentication error. Please sign in again.');
          return;
        }
        
        if (data?.user?.id) {
          setUserId(data.user.id);
        } else {
          displayError('You must be signed in to use the form builder.');
          navigate('/login');
        }
      } catch (error) {
        console.error('Unexpected error fetching user:', error);
      }
    };
    
    fetchUser();
  }, [navigate]);

  // Check database structure and fix issues if needed
  useEffect(() => {
    const checkDatabaseStructure = async () => {
      try {
        // Try to access the forms table to check if it exists and has proper structure
        const { error } = await supabase
          .from('forms')
          .select('id, json_data')
          .limit(1);
          
        if (error) {
          console.log('Database structure check failed, attempting auto-fix:', error.message);
          
          // If there's an error with the database structure, try to fix it automatically
          if (error.message.includes('does not exist') || 
              error.message.includes('column') || 
              error.message.includes('not found') ||
              error.message.includes('schema cache')) {
            
            // Try to set up the tables
            console.log('Auto-fixing database structure...');
            const setupResult = await setupTables();
            console.log('Auto-fix result:', setupResult);
            
            if (setupResult.success) {
              console.log('Database structure fixed automatically');
            } else {
              // Don't show an error here, we'll let the user trigger the fix manually if needed
              console.log('Could not auto-fix database structure:', setupResult.message);
            }
          }
        } else {
          console.log('Database structure check passed');
        }
      } catch (error) {
        console.error('Error checking database structure:', error);
      }
    };
    
    // Run the check when the component mounts
    checkDatabaseStructure();
  }, []); // Only run once on component mount

  // Clean up timeout on unmount
  useEffect(() => {
    return () => {
      if (errorTimeoutRef.current) {
        clearTimeout(errorTimeoutRef.current);
      }
    };
  }, []);

  // Confetti explosion configuration
  const confettiConfig = {
    force: 1.5,
    duration: 3000,
    particleCount: 400,
    width: 1200,
    colors: [
      '#FF1493', // bright pink
      '#00FFFF', // cyan
      '#FF4500', // orange red
      '#7FFF00', // chartreuse
      '#FFD700', // gold
      '#FF00FF', // magenta
      '#00FF00', // lime
      '#1E90FF', // dodger blue
      '#FFFF00', // yellow
      '#FF69B4', // hot pink
      '#00FA9A' // spring green
    ]
  };

  // Improved confetti configurations with more particles and better positioning
  const modernConfettiConfig = {
    small: {
      force: 1.0,
      duration: 3000,
      particleCount: 150,
      width: 300,
      colors: [
        '#FF1493', // bright pink
        '#00FFFF', // cyan
        '#FF4500', // orange red
        '#7FFF00', // chartreuse
        '#FFD700', // gold
        '#FF00FF', // magenta
        '#00FF00', // lime
        '#1E90FF', // dodger blue
        '#FFFF00', // yellow
        '#FF69B4', // hot pink
        '#00FA9A' // spring green
      ],
    },
    medium: {
      force: 1.2,
      duration: 3500,
      particleCount: 250,
      width: 600,
      colors: [
        '#FF1493', // bright pink
        '#00FFFF', // cyan
        '#FF4500', // orange red
        '#7FFF00', // chartreuse
        '#FFD700', // gold
        '#FF00FF', // magenta
        '#00FF00', // lime
        '#1E90FF', // dodger blue
        '#FFFF00', // yellow
        '#FF69B4', // hot pink
        '#00FA9A' // spring green
      ],
    },
    large: {
      force: 1.6,
      duration: 4000,
      particleCount: 400,
      width: 900,
      colors: [
        '#FF1493', // bright pink
        '#00FFFF', // cyan
        '#FF4500', // orange red
        '#7FFF00', // chartreuse
        '#FFD700', // gold
        '#FF00FF', // magenta
        '#00FF00', // lime
        '#1E90FF', // dodger blue
        '#FFFF00', // yellow
        '#FF69B4', // hot pink
        '#00FA9A' // spring green
      ],
    }
  };

  const [showSmallConfetti, setShowSmallConfetti] = useState(false);
  const [showMediumConfetti, setShowMediumConfetti] = useState(false);
  const [showLargeConfetti, setShowLargeConfetti] = useState(false);

  // Function to trigger staggered confetti for a more modern effect
  const triggerModernConfetti = () => {
    console.log('Triggering modern confetti effect');
    
    // Clear any existing confetti first
    setIsExploding(false);
    setShowLargeConfetti(false);
    setShowMediumConfetti(false);
    setShowSmallConfetti(false);
    
    // Create a custom canvas for better control
    const canvas = document.createElement('canvas');
    canvas.className = '__confetti';
    canvas.style.position = 'fixed';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.zIndex = '100000';
    canvas.style.pointerEvents = 'none';
    document.body.appendChild(canvas);
    
    // Use our custom canvas for confetti
    const myConfetti = confetti.create(canvas, {
      resize: true,
      useWorker: true
    });
    
    // Brighter colors
    const brightColors = [
      '#FF1493', // bright pink
      '#00FFFF', // cyan
      '#FF4500', // orange red
      '#7FFF00', // chartreuse
      '#FFD700', // gold
      '#FF00FF', // magenta
      '#00FF00', // lime
      '#1E90FF', // dodger blue
      '#FFFF00', // yellow
      '#FF69B4', // hot pink
      '#00FA9A', // spring green
      '#FF6347'  // tomato
    ];
    
    // For simpler confetti, show only one ConfettiExplosion component
    setIsExploding(true);
    
    // Short delay to ensure clean slate
    setTimeout(() => {
      // Left side burst - from far left border of modal
      myConfetti({
        particleCount: 100,
        angle: 45, // Angled upward from left border
        spread: 70,
        origin: { x: 0.05, y: 0.6 }, // Position at left border of modal
        colors: brightColors,
        ticks: 200,
        disableForReducedMotion: true,
        scalar: 0.9,
        gravity: 0.3,
        decay: 0.94,
        startVelocity: 45,
        zIndex: 100000,
      });
      
      // Right side burst - from far right border of modal
      myConfetti({
        particleCount: 100,
        angle: 135, // Angled upward from right border
        spread: 70,
        origin: { x: 0.95, y: 0.6 }, // Position at right border of modal
        colors: brightColors,
        ticks: 200,
        disableForReducedMotion: true,
        scalar: 0.9,
        gravity: 0.3,
        decay: 0.94,
        startVelocity: 45,
        zIndex: 100000,
      });
      
      // Clean up
      setTimeout(() => {
        setIsExploding(false);
        document.body.removeChild(canvas);
      }, 4000);
    }, 50);
  };

  // Create survey creator options
  const options = {
    showLogicTab: true,
    showTranslationTab: false,
    showEmbeddedSurveyTab: false,
    isAutoSave: false,
    showJSONEditorTab: false,
    showThemeTab: true,
    haveCommercialLicense: true, // Set to true to hide license message
  };

  useEffect(() => {
    // Add custom style to hide the license message
    const styleElement = document.createElement('style');
    styleElement.innerHTML = overrideStyles;
    document.head.appendChild(styleElement);

    return () => {
      // Clean up when component unmounts
      document.head.removeChild(styleElement);
    };
  }, []);

  useEffect(() => {
    if (creatorRef.current) return;

    // Initialize SurveyJS creator
    const creator = new SurveyCreator(options);
    creatorRef.current = creator;

    // Set default theme and colors - updated to blue tones
    creator.theme = {
      backgroundImage: "",
      backgroundImageFit: "cover",
      backgroundImageAttachment: "scroll",
      backgroundOpacity: 1,
      cssVariables: {
        "--sjs-general-backcolor": "#FFFFFF",
        "--sjs-general-backcolor-dark": "#FFFFFF",
        "--sjs-general-backcolor-dim": "#FFFFFF",
        "--sjs-general-backcolor-dim-light": "#FFFFFF",
        "--sjs-general-backcolor-dim-dark": "#FFFFFF",
        "--sjs-panel-backcolor": "#FFFFFF",
        "--sjs-question-background": "#FFFFFF",
        "--sjs-editor-background": "#FFFFFF",
        "--sjs-window-backcolor": "#FFFFFF",
        "--sjs-general-forecolor": "rgba(0, 0, 0, 0.91)",
        "--sjs-general-forecolor-light": "rgba(0, 0, 0, 0.45)",
        "--sjs-general-dim-forecolor": "rgba(0, 0, 0, 0.91)",
        "--sjs-general-dim-forecolor-light": "rgba(0, 0, 0, 0.45)",
        "--sjs-primary-backcolor": "rgba(0, 0, 0, 1)", // Changed to black
        "--sjs-primary-backcolor-light": "rgba(0, 0, 0, 0.1)",
        "--sjs-primary-backcolor-dark": "rgba(0, 0, 0, 0.8)",
        "--sjs-primary-forecolor": "rgba(255, 255, 255, 1)",
        "--sjs-primary-forecolor-light": "rgba(255, 255, 255, 0.25)",
        "--sjs-base-unit": "8px",
        "--sjs-corner-radius": "4px",
        "--sjs-secondary-backcolor": "rgba(0, 0, 0, 1)", // Changed to black
        "--sjs-secondary-backcolor-light": "rgba(0, 0, 0, 0.1)",
        "--sjs-secondary-backcolor-dark": "rgba(0, 0, 0, 0.8)",
        "--sjs-secondary-forecolor": "rgba(255, 255, 255, 1)",
        "--sjs-secondary-forecolor-light": "rgba(255, 255, 255, 0.25)",
        "--sjs-shadow-medium": "0px 2px 6px 0px rgba(0, 0, 0, 0.1)",
        "--sjs-shadow-large": "0px 8px 16px 0px rgba(0, 0, 0, 0.1)",
        "--sjs-shadow-inner": "inset 0px 1px 2px 0px rgba(0, 0, 0, 0.15)",
        "--sjs-border-light": "rgba(0, 0, 0, 0.09)",
        "--sjs-border-default": "rgba(0, 0, 0, 0.16)",
        "--sjs-border-inside": "rgba(0, 0, 0, 0.16)",
        "--sjs-special-red": "rgba(229, 10, 62, 1)",
        "--sjs-special-red-light": "rgba(229, 10, 62, 0.1)",
        "--sjs-special-red-forecolor": "rgba(255, 255, 255, 1)",
        "--sjs-special-green": "rgba(0, 0, 0, 1)", // Changed to black to match primary theme
        "--sjs-special-green-light": "rgba(0, 0, 0, 0.1)",
        "--sjs-special-green-forecolor": "rgba(255, 255, 255, 1)",
        "--sjs-special-blue": "rgba(67, 127, 217, 1)", 
        "--sjs-special-blue-light": "rgba(67, 127, 217, 0.1)",
        "--sjs-special-blue-forecolor": "rgba(255, 255, 255, 1)",
        "--sjs-special-yellow": "rgba(0, 0, 0, 1)", // Changed to black to match theme
        "--sjs-special-yellow-light": "rgba(0, 0, 0, 0.1)",
        "--sjs-special-yellow-forecolor": "rgba(255, 255, 255, 1)",
      }
    };

    // Load form data if formId exists and it's not a new form request
    if (formId && !isNewForm) {
      loadFormData(formId);
    } else {
      // Start with empty new form
      setLoading(false);
      creator.text = JSON.stringify({
        title: "GB",
        description: "Kaleb Rowland | (615) 478-6315 | kaleb@615.company",
        logo: "",
        logoWidth: "auto",
        logoHeight: "auto",
        logoFit: "cover",
        logoPosition: "right",
        completedHtml: "<h3>Thank you for your feedback!</h3>",
        pages: [
          {
            name: "page1",
            elements: [
              {
                type: "text",
                name: "fullName",
                title: "Full Name",
                isRequired: true,
                placeholder: "Enter your full name"
              },
              {
                type: "text",
                name: "email",
                title: "Email",
                isRequired: true,
                inputType: "email",
                placeholder: "Enter your email address"
              }
            ]
          }
        ],
        // Custom property for form name
        name: "New Lead Form",
      });
    }

    // Save form when user clicks save button
    creator.saveSurveyFunc = () => {
      saveForm(creator);
    };

  }, [formId, isNewForm]);

  const loadFormData = async (id: string) => {
    try {
      setLoading(true);
      // Fetch form data from Supabase
      const { data, error } = await supabase
        .from('forms')
        .select('*')
        .eq('id', id)
        .single();
        
      if (error) {
        throw error;
      }
      
      if (data) {
        setFormData(data);
        
        // Set form type if available
        if (data.form_type && (data.form_type === 'contact' || data.form_type === 'lead' || data.form_type === 'questionnaire')) {
          setFormType(data.form_type);
        }
        
        if (creatorRef.current) {
          creatorRef.current.text = data.json_data;
        }
        // Set public URL for sharing if formId exists
        if (data.id) {
          // Use our own domain with the public route
          const currentDomain = window.location.origin;
          setPublicUrl(`${currentDomain}/public/${data.id}`);
          setEmbedCode(`<div class="gb-p-${data.id}"></div><script src="${currentDomain}/embed.js" data-id="${data.id}"></script>`);
        }
      }
      setLoading(false);
      return true;
    } catch (error) {
      console.error('Error loading form:', error);
      setLoading(false);
      return false;
    }
  };

  const saveForm = async (creator: SurveyCreator) => {
    try {
      setLoading(true);
      // Parse the survey data
      const surveyData = JSON.parse(creator.text);
      
      // Ensure the form name is set correctly
      const formName = formData?.name || surveyData.name || "New Form";
      
      // Update the name in the survey JSON
      surveyData.name = formName;
      creator.text = JSON.stringify(surveyData);
      
      let savedFormId = formId;
      
      // Save form data to Supabase
      if (formId && !isNewForm) {
        // Update existing form
        const { error } = await supabase
          .from('forms')
          .update({
            name: formName,
            json_data: creator.text,
            updated_at: new Date(),
            is_published: true,
            ...(formType && { form_type: formType })
          })
          .eq('id', formId);

        if (error) throw error;
      } else {
        // Create new form
        if (!userId) {
          setLoading(false);
          displayError('You must be signed in to create a form. Please sign in and try again.');
          return;
        }
        
        console.log('Creating new form with user ID:', userId);
        
        const { data, error } = await supabase
          .from('forms')
          .insert({
            name: formName,
            json_data: creator.text,
            user_id: userId,
            is_published: true,
            updated_at: new Date(),
            // Use formType if available, otherwise use 'general' as a fallback
            form_type: formType || 'general'
          })
          .select('*');
        
        console.log('Form creation response:', { data, error });
        
        if (error) {
          setLoading(false);
          displayError(`Error creating form: ${error.message || 'Database error'}`);
          return;
        }
        
        if (!data || data.length === 0) {
          setLoading(false);
          displayError("Error: No data returned after form creation. Please try again.");
          return;
        }
        
        // Success! Set the form ID and continue
        savedFormId = data[0].id;
        setSavedFormId(data[0].id);
        
        // Update form ID in URL without reload
        window.history.replaceState(null, '', `/form-builder/${savedFormId}`);
        
        // Update state with the new form ID
        const currentDomain = window.location.origin;
        setPublicUrl(`${currentDomain}/public/${savedFormId}`);
        setEmbedCode(`<div class="gb-p-${savedFormId}"></div><script src="${currentDomain}/embed.js" data-id="${savedFormId}"></script>`);
        
        // Reset the isNewForm flag since we've created and saved a new form
        setIsNewForm(false);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error saving form:', error);
      setLoading(false);
      alert("Error saving form. Please try again.");
    }
  };

  const handleBack = () => {
    navigate('/forms-list');
  };

  const handlePublish = async () => {
    if (!creatorRef.current) {
      displayError("Form editor is not initialized properly. Please refresh the page and try again.");
      return;
    }
    
    try {
      setLoading(true);
      
      // Make sure we have valid JSON before trying to parse it
      let surveyData;
      try {
        surveyData = JSON.parse(creatorRef.current.text);
      } catch (parseError) {
        console.error('Error parsing form JSON:', parseError);
        setLoading(false);
        displayError("The form contains invalid JSON data. Please check your form structure.");
        return;
      }
      
      // Ensure the form name is set correctly
      const formName = formData?.name || surveyData.name || "New Form";
      
      // Update the name in the survey JSON
      surveyData.name = formName;
      creatorRef.current.text = JSON.stringify(surveyData);
      
      // Check for userId, which may not be set
      if (!userId) {
        setLoading(false);
        displayError("You must be signed in to publish forms. Please sign in and try again.");
        return;
      }
      
      try {
        // If updating existing form and not forced to create new
        if (formId && !isNewForm) {
          // Update existing form
          const { error } = await supabase
            .from('forms')
            .update({
              name: formName,
              json_data: creatorRef.current.text,
              is_published: true,
              updated_at: new Date(),
              ...(formType && { form_type: formType })
            })
            .eq('id', formId);
            
          if (error) {
            throw error;
          }
        } else {
          // Create new form
          const { data, error } = await supabase
            .from('forms')
            .insert({
              name: formName,
              json_data: creatorRef.current.text,
              user_id: userId,
              is_published: true,
              updated_at: new Date(),
              // Use formType if available, otherwise use 'general' as a fallback
              form_type: formType || 'general'
            })
            .select('id');
            
          if (error) {
            throw error;
          }
          
          if (!data || data.length === 0) {
            throw new Error('No data returned after form creation');
          }
          
          // Success! Set the form ID
          const newFormId = data[0].id;
          
          // Update URL with new form ID
          window.history.replaceState(null, '', `/form-builder/${newFormId}`);
          setSavedFormId(newFormId);
          
          // Update state with the new form ID
          const currentDomain = window.location.origin;
          setPublicUrl(`${currentDomain}/public/${newFormId}`);
          setEmbedCode(`<div class="gb-p-${newFormId}"></div><script src="${currentDomain}/embed.js" data-id="${newFormId}"></script>`);
          
          // Reset the isNewForm flag since we've created and saved a new form
          setIsNewForm(false);
        }
        
        // Show the share modal
        setLoading(false);
        setShowShareModal(true);
        // Trigger modern confetti explosion
        triggerModernConfetti();
      } catch (publishError) {
        console.error('Error publishing form:', publishError);
        setLoading(false);
        displayError(`Error publishing form: ${publishError instanceof Error ? publishError.message : 'Unknown error'}`);
      }
    } catch (error) {
      console.error('Error in publish handler:', error);
      setLoading(false);
      displayError(`Unexpected error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleCopyLink = () => {
    try {
      navigator.clipboard.writeText(publicUrl).then(() => {
        setShowLinkCopied(true);
        setTimeout(() => {
          setShowLinkCopied(false);
        }, 2000);
      });
    } catch (err) {
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement('textarea');
      textArea.value = publicUrl;
      textArea.style.position = 'fixed';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setShowLinkCopied(true);
        setTimeout(() => {
          setShowLinkCopied(false);
        }, 2000);
      } catch (err) {
        console.error('Failed to copy: ', err);
      }
      document.body.removeChild(textArea);
    }
  };

  const handleCopyCode = () => {
    try {
      navigator.clipboard.writeText(embedCode).then(() => {
        setShowCodeCopied(true);
        setTimeout(() => {
          setShowCodeCopied(false);
        }, 2000);
      });
    } catch (err) {
      // Fallback for browsers that don't support clipboard API
      const textArea = document.createElement('textarea');
      textArea.value = embedCode;
      textArea.style.position = 'fixed';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        setShowCodeCopied(true);
        setTimeout(() => {
          setShowCodeCopied(false);
        }, 2000);
      } catch (err) {
        console.error('Failed to copy: ', err);
      }
      document.body.removeChild(textArea);
    }
  };

  const handleCloseModal = () => {
    setShowShareModal(false);
    setIsExploding(false);
    setShowSmallConfetti(false);
    setShowMediumConfetti(false);
    setShowLargeConfetti(false);
  };

  // Function to fix database schema
  const handleFixSchema = async () => {
    try {
      setFixingDb(true);
      setErrorMessage('Attempting database schema fixes...');
      
      console.log('Manually fixing database schema');
      const result = await fixFormsSchema();
      console.log('Schema fix result:', result);
      
      if (result.success) {
        // Successfully fixed schema
        setErrorMessage('Database schema fixed successfully! You can now create forms.');
        setShowError(true);
        setShowFixButton(false);
        
        // Clear any existing timeout
        if (errorTimeoutRef.current) {
          clearTimeout(errorTimeoutRef.current);
        }
        
        // Set timeout to clear success message
        errorTimeoutRef.current = setTimeout(() => {
          setShowError(false);
        }, 5000);
        
        // Try loading form data again if we have a form ID
        if (formId) {
          await loadFormData(formId);
        }
      } else {
        // Schema fix failed - Let's try a more direct approach for the json_data issue
        try {
          // Special fix for json_data column issue
          console.log('Attempting specialized fix for json_data column issue');
          
          // Try to run the setupTables function which will recreate the table structure
          const setupResult = await setupTables();
          console.log('Setup tables result:', setupResult);
          
          if (setupResult.success) {
            setErrorMessage('Database schema fixed successfully via table setup! You can now create forms.');
            setShowError(true);
            setShowFixButton(false);
            
            // Try loading form data again if we have a form ID
            if (formId) {
              await loadFormData(formId);
            }
          } else {
            // If still failing, show error with more details
            setErrorMessage(`Database fix failed: ${result.message}. Please try refreshing the page or contact support.`);
          }
        } catch (specialFixError) {
          console.error('Error during specialized fix:', specialFixError);
          setErrorMessage(`Database fix failed: ${result.message}. Please try refreshing the page.`);
        }
      }
    } catch (error) {
      console.error('Error fixing database schema:', error);
      setErrorMessage(`Error fixing database: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setFixingDb(false);
    }
  };

  // Add this function to handle form name updates
  useEffect(() => {
    if (creatorRef.current) {
      // Add a callback to update the form name when it changes in the editor
      const updateNameCallback = (sender: any, options: any) => {
        if (options.name === "name" && options.target && options.target.getType() === "survey") {
          try {
            const surveyJSON = JSON.parse(creatorRef.current?.text || "{}");
            if (surveyJSON.name) {
              setFormData((prev: FormData | null) => prev ? { ...prev, name: surveyJSON.name } : null);
            }
          } catch (error) {
            console.error("Error parsing survey JSON:", error);
          }
        }
      };
      
      creatorRef.current.onPropertyChanged.add(updateNameCallback);
      
      // Clean up the callback when the component unmounts
      return () => {
        if (creatorRef.current) {
          creatorRef.current.onPropertyChanged.remove(updateNameCallback);
        }
      };
    }
  }, [creatorRef.current]);

  // Add function to handle form name update
  const handleUpdateFormName = () => {
    if (!formNameInput.trim()) return;
    
    try {
      if (creatorRef.current) {
        const surveyJSON = JSON.parse(creatorRef.current.text);
        surveyJSON.name = formNameInput.trim();
        creatorRef.current.text = JSON.stringify(surveyJSON);
        
        // Update the displayed form name
        setFormData((prev: { name: string } | null) => prev ? { ...prev, name: formNameInput.trim() } : { name: formNameInput.trim() });
        
        // Close the modal
        setShowNameEditModal(false);
      }
    } catch (error) {
      console.error("Error updating form name:", error);
      displayError("Failed to update form name. Please try again.");
    }
  };

  return (
    <div className="fixed inset-0 bg-white z-50 flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-gray-200 shadow-sm bg-white">
        <div className="flex items-center gap-2">
          <button onClick={handleBack} className="text-gray-600">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M19 12H5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M12 19L5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div className="flex items-center">
            <h1 className="text-xl font-medium text-gray-900">
              {formData?.name || "New Form"}
            </h1>
            <button 
              onClick={() => {
                setFormNameInput(formData?.name || "New Form");
                setShowNameEditModal(true);
              }}
              className="ml-2 text-gray-500 hover:text-gray-700"
              title="Edit form name"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M18.5 2.49998C18.8978 2.10216 19.4374 1.87866 20 1.87866C20.5626 1.87866 21.1022 2.10216 21.5 2.49998C21.8978 2.89781 22.1213 3.43737 22.1213 3.99998C22.1213 4.56259 21.8978 5.10216 21.5 5.49998L12 15L8 16L9 12L18.5 2.49998Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <p className="text-xs text-gray-500 ml-1">
              {formType ? `${formType.charAt(0).toUpperCase() + formType.slice(1)} form` : 'Form'} | {formData?.updated_at ? 
                `Last saved ${new Date(formData.updated_at).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'})}` : 
                'Not saved yet'}
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-md">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="2"/>
              <path d="M8 7H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <path d="M8 12H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <path d="M8 17H12" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
          <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-md">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="2"/>
              <path d="M14.5 9.5L9.5 14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <path d="M9.5 9.5L14.5 14.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
          <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-md">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="6" r="2" fill="currentColor"/>
              <circle cx="12" cy="12" r="2" fill="currentColor"/>
              <circle cx="12" cy="18" r="2" fill="currentColor"/>
            </svg>
          </button>
          <button className="ml-3 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-md text-gray-700 font-medium"
            onClick={() => {
              if (creatorRef.current) {
                try {
                  // Open the preview window
                  const json = creatorRef.current.text;
                  const surveyData = JSON.parse(json);
                  const win = window.open('about:blank', '_blank');
                  if (win) {
                    win.document.write(`
                      <html>
                        <head>
                          <title>Form Preview</title>
                          <link href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css" rel="stylesheet">
                        </head>
                        <body class="bg-gray-50 p-4">
                          <div class="max-w-4xl mx-auto bg-white rounded-lg shadow p-6">
                            <h1 class="text-2xl font-bold mb-4">${surveyData.title || 'Form Preview'}</h1>
                            <p class="mb-6">${surveyData.description || ''}</p>
                            <div id="surveyContainer"></div>
                          </div>
                          <script src="https://unpkg.com/survey-jquery@1.9.60/survey.jquery.min.js"></script>
                          <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
                          <script>
                            $(function() {
                              const surveyJson = ${json};
                              const survey = new Survey.Model(surveyJson);
                              $("#surveyContainer").Survey({ model: survey });
                            });
                          </script>
                        </body>
                      </html>
                    `);
                    win.document.close();
                  }
                } catch (error) {
                  console.error("Error opening preview:", error);
                  alert("Could not open preview. Please check the form structure.");
                }
              }
            }}
          >
            PREVIEW
          </button>
          <button 
            onClick={handlePublish}
            className="ml-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 rounded-md text-white font-medium"
          >
            PUBLISH
          </button>
        </div>
      </header>

      {/* Error notification with fix button */}
      {showError && (
        <div className={`fixed top-16 right-4 z-[1000] max-w-md p-4 rounded-md shadow-lg ${errorMessage.includes('fixed successfully') ? 'bg-green-100 border border-green-400' : 'bg-red-100 border border-red-400'}`}>
          <div className="flex items-start">
            <div className="flex-shrink-0">
              {errorMessage.includes('fixed successfully') ? (
                <svg className="h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="h-5 w-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              )}
            </div>
            <div className="ml-3 w-full">
              <p className={`text-sm font-medium ${errorMessage.includes('fixed successfully') ? 'text-green-800' : 'text-red-800'}`}>
                {errorMessage}
              </p>
              
              {showFixButton && (
                <div className="mt-3">
                  <p className="text-sm text-gray-600 mb-2">
                    It looks like there might be a database schema issue. This can happen when updating or when tables haven't been correctly set up.
                  </p>
                  <button
                    className="w-full px-4 py-2 bg-blue-600 text-white rounded-md shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 text-sm font-medium"
                    onClick={handleFixSchema}
                    disabled={fixingDb}
                  >
                    {fixingDb ? (
                      <span className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Fixing Database...
                      </span>
                    ) : (
                      "Fix Database Schema Issues"
                    )}
                  </button>
                </div>
              )}
            </div>
            <div className="ml-auto pl-3">
              <button
                className="inline-flex rounded-md text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                onClick={() => setShowError(false)}
              >
                <span className="sr-only">Close</span>
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-hidden relative">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
          </div>
        ) : creatorRef.current && (
          <SurveyCreatorComponent creator={creatorRef.current} />
        )}
      </div>

      {/* Main Confetti - outside modal for global visibility */}
      {isExploding && (
        <div className="fixed inset-0 z-[100000] pointer-events-none">
          <ConfettiExplosion {...confettiConfig} />
        </div>
      )}

      {/* Form Name Edit Modal */}
      <Transition appear show={showNameEditModal} as={Fragment}>
        <Dialog as="div" className="relative z-[1001]" onClose={() => setShowNameEditModal(false)}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/30" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4 text-center">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-md transform overflow-hidden rounded-lg bg-white p-6 text-left align-middle shadow-xl transition-all">
                  <Dialog.Title
                    as="h3"
                    className="text-lg font-medium leading-6 text-gray-900"
                  >
                    Edit Form Name
                  </Dialog.Title>
                  <div className="mt-4">
                    <input
                      type="text"
                      className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      value={formNameInput}
                      onChange={(e) => setFormNameInput(e.target.value)}
                      placeholder="Enter form name"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleUpdateFormName();
                        }
                      }}
                    />
                  </div>

                  <div className="mt-6 flex justify-end space-x-3">
                    <button
                      type="button"
                      className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                      onClick={() => setShowNameEditModal(false)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="inline-flex justify-center rounded-md border border-transparent bg-blue-500 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                      onClick={handleUpdateFormName}
                    >
                      Save
                    </button>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>

      {/* Modern Confetti Layer - higher z-index to ensure visibility over everything */}
      <div className="fixed inset-0 z-[100000] pointer-events-none overflow-hidden">
        {showLargeConfetti && (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <ConfettiExplosion {...modernConfettiConfig.large} />
          </div>
        )}
        
        {showMediumConfetti && (
          <>
            <div className="absolute top-[40%] left-[30%] transform -translate-x-1/2 -translate-y-1/2">
              <ConfettiExplosion {...modernConfettiConfig.medium} />
            </div>
            <div className="absolute top-[40%] left-[70%] transform -translate-x-1/2 -translate-y-1/2">
              <ConfettiExplosion {...modernConfettiConfig.medium} />
            </div>
          </>
        )}
        
        {showSmallConfetti && (
          <>
            <div className="absolute top-[30%] left-[20%] transform -translate-x-1/2 -translate-y-1/2">
              <ConfettiExplosion {...modernConfettiConfig.small} />
            </div>
            <div className="absolute top-[30%] left-1/2 transform -translate-x-1/2 -translate-y-1/2">
              <ConfettiExplosion {...modernConfettiConfig.small} />
            </div>
            <div className="absolute top-[30%] left-[80%] transform -translate-x-1/2 -translate-y-1/2">
              <ConfettiExplosion {...modernConfettiConfig.small} />
            </div>
          </>
        )}
      </div>

      {/* Share Modal using Headless UI */}
      <Transition appear show={showShareModal} as={Fragment}>
        <Dialog as="div" className="relative z-[1000]" onClose={handleCloseModal}>
          {/* Hide the SurveyJS toolbar when modal is open */}
          {showShareModal && (
            <style>
              {`
                .svc-side-bar {
                  display: none !important;
                }
              `}
            </style>
          )}
          
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 backdrop-blur-[2px] bg-gray-600/20" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-4">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-xl transform overflow-hidden rounded-lg bg-white shadow-xl transition-all">
                  <div className="flex justify-between items-center border-b border-gray-200 p-5">
                    <Dialog.Title as="h2" className="text-2xl font-bold text-gray-800">
                      Share your lead form
                    </Dialog.Title>
                    <button onClick={handleCloseModal} className="text-gray-500 hover:text-gray-700">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        <path d="M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  </div>
                  
                  <div className="p-5">
                    <div className="mb-8">
                      <h3 className="text-lg font-medium text-gray-500 mb-4">SHARE VIA URL</h3>
                      <div className="flex items-center relative">
                        <div className="flex-1 bg-gray-50 p-4 rounded-l-md text-gray-900 border border-r-0 border-gray-200 overflow-hidden overflow-ellipsis whitespace-nowrap flex items-center justify-between">
                          <span className="overflow-hidden overflow-ellipsis whitespace-nowrap">{publicUrl}</span>
                          <button 
                            onClick={handleCopyLink} 
                            className="ml-2 text-gray-500 hover:text-gray-800 inline-flex items-center"
                            title="Copy URL"
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                              <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z"></path>
                              <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z"></path>
                            </svg>
                          </button>
                        </div>
                        <button 
                          onClick={handleCopyLink} 
                          className="bg-white rounded-r-md border border-gray-200 p-4 font-semibold text-gray-800 hover:bg-gray-50 flex items-center relative"
                        >
                          {showLinkCopied && (
                            <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded">
                              Copied!
                            </div>
                          )}
                          <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M8 8V6C8 5.46957 8.21071 4.96086 8.58579 4.58579C8.96086 4.21071 9.46957 4 10 4H18C18.5304 4 19.0391 4.21071 19.4142 4.58579C19.7893 4.96086 20 5.46957 20 6V14C20 14.5304 19.7893 15.0391 19.4142 15.4142C19.0391 15.7893 18.5304 16 18 16H16V18C16 18.5304 15.7893 19.0391 15.4142 19.4142C15.0391 19.7893 14.5304 20 14 20H6C5.46957 20 4.96086 19.7893 4.58579 19.4142C4.21071 19.0391 4 18.5304 4 18V10C4 9.46957 4.21071 8.96086 4.58579 8.58579C4.96086 8.21071 5.46957 8 6 8H8Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          COPY LINK
                        </button>
                      </div>
                      <p className="text-gray-600 mt-2">
                        Share your lead form on your social channels, link-in-bio, email, website or DMs.
                      </p>
                    </div>
                    
                    <div className="mb-4">
                      <h3 className="text-lg font-medium text-gray-500 mb-4">EMBED ON WEBSITE</h3>
                      <div className="flex items-center relative">
                        <div className="flex-1 bg-gray-50 p-4 rounded-l-md text-gray-900 border border-r-0 border-gray-200 overflow-hidden overflow-ellipsis whitespace-nowrap flex items-center justify-between">
                          <span className="overflow-hidden overflow-ellipsis whitespace-nowrap">{embedCode}</span>
                          <button 
                            onClick={handleCopyCode} 
                            className="ml-2 text-gray-500 hover:text-gray-800 inline-flex items-center"
                            title="Copy embed code"
                          >
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                              <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z"></path>
                              <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z"></path>
                            </svg>
                          </button>
                        </div>
                        <button 
                          onClick={handleCopyCode} 
                          className="bg-white rounded-r-md border border-gray-200 p-4 font-semibold text-gray-800 hover:bg-gray-50 flex items-center relative"
                        >
                          {showCodeCopied && (
                            <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded">
                              Copied!
                            </div>
                          )}
                          <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M16 18L22 12L16 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                            <path d="M8 6L2 12L8 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                          COPY CODE
                        </button>
                      </div>
                      <p className="text-gray-600 mt-2">
                        Need help? See our guides for embedding a lead form on your site, or <a href="#" className="text-gray-800 underline">learn more</a>.
                      </p>
                      
                      {/* Add embed tester */}
                      <div className="mt-6 border-t border-gray-200 pt-4">
                        <h3 className="text-lg font-medium text-gray-500 mb-4">EMBED TESTER</h3>
                        <div className="bg-gray-50 p-4 rounded-md border border-gray-200">
                          <div className="mb-2 text-sm text-gray-600">
                            Preview how your form will look when embedded:
                          </div>
                          <div className="border border-gray-300 bg-white p-4 rounded">
                            {(formId || savedFormId) ? (
                              <iframe 
                                src={`${window.location.origin}/public/${formId || savedFormId}`}
                                style={{
                                  width: '100%',
                                  height: '500px',
                                  border: 'none',
                                  borderRadius: '8px',
                                  overflow: 'hidden'
                                }}
                                title="Lead Form Preview"
                                allowTransparency={true}
                              />
                            ) : (
                              <div className="p-4 text-gray-500 text-center">Form preview will appear here after saving</div>
                            )}
                          </div>
                          <div className="mt-4 text-sm text-gray-600 flex items-center">
                            <div className={`w-3 h-3 rounded-full ${formId || savedFormId ? 'bg-green-500' : 'bg-yellow-500'} mr-2`}></div>
                            <span id="embed-test-status">
                              {formId || savedFormId ? 'Embed code is ready for use' : 'Save your form to generate embed code'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="border-t border-gray-200 pt-6 pb-2 flex items-center">
                      <svg className="w-6 h-6 text-gray-400 mr-2" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                        <path d="M10 8.5V15.5M14 8.5V15.5" stroke="currentColor" strokeWidth="2"/>
                      </svg>
                      <span className="text-gray-400">WIX</span>
                    </div>
                  </div>
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </div>
  );
};

export default SurveyJSFormBuilder; 