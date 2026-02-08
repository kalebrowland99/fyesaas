import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SurveyCreator, SurveyCreatorComponent } from 'survey-creator-react';
import 'survey-core/survey-core.css';
import 'survey-creator-core/survey-creator-core.css';
import { supabase } from '../../lib/supabase';
import { Dialog } from '@headlessui/react';
import '../contract-form/survey-theme-override.css';
import Spinner from '../common/Spinner';
import { useDebounce } from '../../hooks/useDebounce';

const minimalContactOptions = {
  showLogicTab: false,
  showTranslationTab: false,
  showEmbeddedSurveyTab: false,
  showJSONEditorTab: false,
  showThemeTab: false,
  showPropertyGrid: false,
  questionTypes: ['text', 'email', 'comment'], // Minimal types for contact
  haveCommercialLicense: true,
};

const ContactFormBuilder = () => {
  const navigate = useNavigate();
  const { formId } = useParams();
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState<any>(null);
  const creatorRef = useRef<SurveyCreator | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [isNewForm, setIsNewForm] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [publicUrl, setPublicUrl] = useState("");
  const [embedCode, setEmbedCode] = useState("");
  const [isPublishing, setIsPublishing] = useState(false);
  const [formName, debouncedFormName, setFormNameDebounced] = useDebounce('New Contact Form', 500);

  useEffect(() => {
    const fetchUser = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (data?.user?.id) setUserId(data.user.id);
      else navigate('/login');
    };
    fetchUser();
  }, [navigate]);

  useEffect(() => {
    if (creatorRef.current) return;
    const creator = new SurveyCreator(minimalContactOptions);
    creatorRef.current = creator;
    if (formId) {
      loadFormData(formId);
    } else {
      setLoading(false);
      creator.text = JSON.stringify({
        title: 'New Contact Form',
        description: 'A simple contact form for inquiries.',
        pages: [
          {
            name: 'page1',
            elements: [
              { type: 'text', name: 'fullName', title: 'Full Name', isRequired: true },
              { type: 'text', name: 'email', title: 'Email', isRequired: true, inputType: 'email' },
              { type: 'comment', name: 'message', title: 'Message', isRequired: true },
            ],
          },
        ],
      });
      setFormNameDebounced('New Contact Form');
    }
    creator.saveSurveyFunc = () => saveForm(creator);
  }, [formId]);

  useEffect(() => {
    if (creatorRef.current) {
      try {
        const surveyData = JSON.parse(creatorRef.current.text);
        surveyData.title = debouncedFormName;
        delete surveyData.name;
        creatorRef.current.text = JSON.stringify(surveyData);
      } catch {}
    }
  }, [debouncedFormName]);

  useEffect(() => {
    // Inject CSS to hide the SurveyJS sidebar and floating tool icons
    const style = document.createElement('style');
    style.innerHTML = `
      .svc-side-bar { display: none !important; }
      .sv-action-bar, .sv-action-bar-item, .sv-action-bar-separator, .sv-action-bar--vertical, .sv-action-bar-item--icon, .sv-action-bar-item--with-title, .sv-action-bar-item--active, .sv-action-bar-item--disabled, .sv-action-bar-item--hidden, .sv-action-bar-item--pressed, .sv-action-bar-item--dropdown, .sv-action-bar-item--dropdown-opened, .sv-action-bar-item--dropdown-closed, .sv-action-bar-item--dropdown-disabled, .sv-action-bar-item--dropdown-hidden, .sv-action-bar-item--dropdown-pressed, .sv-action-bar-item--dropdown-with-title, .sv-action-bar-item--dropdown-with-icon, .sv-action-bar-item--dropdown-with-title-and-icon, .sv-action-bar-item--dropdown-with-title-and-icon-opened, .sv-action-bar-item--dropdown-with-title-and-icon-closed, .sv-action-bar-item--dropdown-with-title-and-icon-disabled, .sv-action-bar-item--dropdown-with-title-and-icon-hidden, .sv-action-bar-item--dropdown-with-title-and-icon-pressed, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-opened, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-closed, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-disabled, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-hidden, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-pressed, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-with-title, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-with-icon, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-with-title-and-icon, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-with-title-and-icon-opened, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-with-title-and-icon-closed, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-with-title-and-icon-disabled, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-with-title-and-icon-hidden, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-with-title-and-icon-pressed, .sv-action-bar-item--dropdown-with-title-and-icon-dropdown-with-title-and-icon-dropdown {
        display: none !important;
      }
      .svc-creator__toolbox, .svc-creator__toolbox-button, .svc-creator__toolbox-button svg, .svc-creator__toolbox-button .sv-svg-icon, .svc-creator__toolbox-button .sv-svg-icon svg {
        display: none !important;
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(style);
    };
  }, []);

  const loadFormData = async (id: string) => {
    setLoading(true);
    const { data, error } = await supabase.from('forms').select('*').eq('id', id).single();
    if (data) {
      setFormData(data);
      if (creatorRef.current) creatorRef.current.text = data.json_data;
      let loadedName = data.name;
      try {
        const json = JSON.parse(data.json_data);
        if (json.title) {
          setFormNameDebounced(json.title);
        } else if (json.name) {
          setFormNameDebounced(json.name);
        } else {
          setFormNameDebounced(loadedName || 'New Contact Form');
        }
      } catch {
        setFormNameDebounced(loadedName || 'New Contact Form');
      }
    }
    setLoading(false);
  };

  const saveForm = async (creator: SurveyCreator) => {
    setLoading(true);
    const surveyData = JSON.parse(creator.text);
    surveyData.title = debouncedFormName;
    delete surveyData.name;
    creator.text = JSON.stringify(surveyData);
    if (formId && !isNewForm) {
      await supabase.from('forms').update({
        name: debouncedFormName,
        json_data: creator.text,
        updated_at: new Date(),
        is_published: true,
        form_type: 'contact',
      }).eq('id', formId);
    } else {
      const { data } = await supabase.from('forms').insert({
        name: debouncedFormName,
        json_data: creator.text,
        user_id: userId,
        is_published: true,
        updated_at: new Date(),
        form_type: 'contact',
      }).select('id');
      if (data && data.length > 0) {
        window.history.replaceState(null, '', `/contact-form-builder/${data[0].id}`);
        setIsNewForm(false);
      }
    }
    setLoading(false);
  };

  const handlePublish = async () => {
    if (!creatorRef.current) return;
    setIsPublishing(true);
    try {
      const surveyData = JSON.parse(creatorRef.current.text);
      surveyData.title = debouncedFormName;
      delete surveyData.name;
      creatorRef.current.text = JSON.stringify(surveyData);
      let savedFormId = formId;
      if (formId && !isNewForm) {
        await supabase.from('forms').update({
          name: debouncedFormName,
          json_data: creatorRef.current.text,
          is_published: true,
          updated_at: new Date(),
          form_type: 'contact',
        }).eq('id', formId);
        savedFormId = formId;
      } else {
        const { data } = await supabase.from('forms').insert({
          name: debouncedFormName,
          json_data: creatorRef.current.text,
          user_id: userId,
          is_published: true,
          updated_at: new Date(),
          form_type: 'contact',
        }).select('id');
        if (data && data.length > 0) {
          savedFormId = data[0].id;
          window.history.replaceState(null, '', `/contact-form-builder/${savedFormId}`);
          setIsNewForm(false);
        }
      }
      const currentDomain = window.location.origin;
      setPublicUrl(`${currentDomain}/public/${savedFormId}`);
      setEmbedCode(`<div class="gb-p-${savedFormId}"></div><script src="${currentDomain}/embed.js" data-id="${savedFormId}"></script>`);
      setShowShareModal(true);
    } catch (error) {
      alert('Error publishing form. Please try again.');
    }
    setIsPublishing(false);
  };

  return (
    <div className="surveyjs-theme-black flex flex-col h-screen w-full">
      <header className="p-4 border-b bg-white flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold">Contact Form Builder</h1>
          <input
            type="text"
            className="ml-4 px-3 py-1 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg font-medium"
            value={formName}
            onChange={e => {
              setFormNameDebounced(e.target.value);
            }}
            placeholder="Form Name"
            style={{ minWidth: 200 }}
          />
        </div>
        <div className="flex gap-2 items-center">
          <button
            onClick={() => {
              if (creatorRef.current && creatorRef.current.selectedElement) {
                creatorRef.current.deleteElement(creatorRef.current.selectedElement);
              } else {
                alert("Please select an element in the form to delete.");
              }
            }}
            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 text-sm font-medium"
            title="Delete Selected Element"
          >
            Delete Selected
          </button>
          <button onClick={() => navigate('/forms-list')} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">Back to Forms</button>
          <button
            className={`px-4 py-2 bg-black text-white rounded hover:bg-gray-900 font-medium flex items-center justify-center transition-all ${isPublishing ? 'opacity-85' : ''}`}
            onClick={handlePublish}
            disabled={isPublishing}
          >
            {isPublishing ? (
              <span className="flex items-center">
                <Spinner size="h-4 w-4" />
                <span className="ml-2">PUBLISHING...</span>
              </span>
            ) : (
              "PUBLISH"
            )}
          </button>
        </div>
      </header>
      <main className="flex-1 overflow-auto">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Spinner size="h-12 w-12" />
          </div>
        ) : (
          (() => {
            if (creatorRef.current) {
              const creator = creatorRef.current; // Explicitly non-null here
              return <SurveyCreatorComponent creator={creator} />;
            }
            return null;
          })()
        )}
      </main>
      {/* Share Modal */}
      <Dialog open={showShareModal} onClose={() => setShowShareModal(false)} className="fixed z-50 inset-0 overflow-y-auto">
        <div className="flex items-center justify-center min-h-screen px-4">
          <div className="fixed inset-0 bg-black opacity-30" />
          <div className="bg-white rounded-lg shadow-lg p-8 z-10 max-w-md w-full mx-auto">
            <Dialog.Title className="text-lg font-semibold mb-4">Form Published!</Dialog.Title>
            <div className="mb-4">
              <div className="font-medium mb-1">Public URL</div>
              <div className="flex items-center bg-gray-100 rounded px-3 py-2">
                <span className="flex-1 text-sm text-gray-700 overflow-x-auto">{publicUrl}</span>
                <button
                  className="ml-2 text-blue-600 hover:text-blue-800 text-xs"
                  onClick={() => { navigator.clipboard.writeText(publicUrl); }}
                >Copy</button>
              </div>
            </div>
            <div className="mb-4">
              <div className="font-medium mb-1">Embed Code</div>
              <div className="flex items-center bg-gray-100 rounded px-3 py-2">
                <span className="flex-1 text-xs text-gray-700 overflow-x-auto">{embedCode}</span>
                <button
                  className="ml-2 text-blue-600 hover:text-blue-800 text-xs"
                  onClick={() => { navigator.clipboard.writeText(embedCode); }}
                >Copy</button>
              </div>
            </div>
            <button
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 w-full"
              onClick={() => setShowShareModal(false)}
            >Close</button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

export default ContactFormBuilder; 