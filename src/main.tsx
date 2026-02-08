import { StrictMode, lazy, Suspense, useEffect, useState } from 'react';
import React from 'react';
import { createRoot } from 'react-dom/client';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from 'react-router-dom';
import './index.css';
import QuestionnaireFormBuilder from './components/questionnaire-form/QuestionnaireFormBuilder.tsx';
import ContractFormBuilder from './components/contract-form/ContractFormBuilder';
import ClientContractSignPage from './components/contract-form/ClientContractSignPage';
import Spinner from './components/common/Spinner';
import { getCurrentUser, onAuthStateChange } from './lib/firebase';
import Layout from './components/Layout';
import FacebookPixelProvider from './components/FacebookPixelProvider';
import SubscriptionPage from './pages/SubscriptionPage';
import * as Sentry from '@sentry/react';
import { AnimatedAIChat } from './components/ui/animated-ai-chat';
import ProtectedChat from './components/ProtectedChat';

// Add a loading component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen bg-gray-50">
    <div className="flex flex-col items-center">
      <Spinner size="h-10 w-10" />
      <h2 className="text-xl font-medium text-gray-700 mt-4">Loading...</h2>
    </div>
  </div>
);

// Lazy load ClientRestrictedPage and SetInitialPasswordPage
const ClientRestrictedPage = lazy(
  () => import('./components/ClientRestrictedPage'),
);
const SetInitialPasswordPage = lazy(
  () => import('./components/auth/SetInitialPasswordPage'),
);

// Root component that handles client invitation verification
const AppRoot = () => {
  Sentry.init({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    // Setting this option to true will send default PII data to Sentry.
    // For example, automatic IP address collection on events
    sendDefaultPii: true,
  });

  // Simplified - no complex invitation logic for now

  return (
    <BrowserRouter>
      <FacebookPixelProvider>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            {/* Home route - checks auth and redirects accordingly */}
            <Route path="/" element={<Home />} />

            {/* Main landing page for non-authenticated users */}
            <Route path="/landing" element={<App />} />
            
            {/* Create interface - Protected route */}
            <Route path="/create" element={<ProtectedChat />} />

            {/* Legal Pages */}
            <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />
            <Route path="/terms-of-service" element={<TermsOfServicePage />} />

            {/* Auth routes */}
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            <Route path="/logout" element={<Logout />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route
              path="/auth/direct-callback"
              element={<DirectAuthCallback />}
            />
            <Route path="/oauth-debug" element={<OAuthDebugger />} />
            <Route
              path="/set-initial-password"
              element={<SetInitialPasswordPage />}
            />

            {/* Onboarding route */}
            <Route
              path="/onboarding"
              element={<ProtectedRoute element={<Onboarding />} />}
            />

            {/* Trial and pricing - floating overlay that includes Dashboard */}
            <Route path="/paywall" element={<Paywall />} />

            {/* Public route for client contract signing */}
            <Route path="/sign/:token" element={<ClientContractSignPage />} />

            {/* Client invitation acceptance route */}
            <Route path="/invitation" element={<InvitationPage />} />

            {/* Protected routes with sidebar layout */}
            <Route
              path="/calendar"
              element={<ProtectedRoute element={<CalendarPage />} />}
            />
            <Route
              path="/projects"
              element={<ProtectedRoute element={<ProjectsList />} />}
            />
            <Route
              path="/projects/:projectId"
              element={<ProtectedRoute element={<ProjectDetail />} />}
            />
            <Route
              path="/clients"
              element={<ProtectedRoute element={<ClientsPage />} />}
            />

            <Route
              path="/clients/:id"
              element={<ProtectedRoute element={<ClientDetailView />} />}
            />

            {/* Subscription management route */}
            <Route
              path="/subscription"
              element={<ProtectedRoute element={<SubscriptionPage />} />}
            />

            {/* Files page route */}
            <Route
              path="/files"
              element={<ProtectedRoute element={<FilesPage />} />}
            />

            {/* Tasks page route */}
            <Route
              path="/tasks"
              element={<ProtectedRoute element={<TasksPage />} />}
            />

            {/* Profile page route */}
            <Route
              path="/profile"
              element={<ProtectedRoute element={<ProfilePage />} />}
            />

            {/* Organization detail route */}
            <Route
              path="/organizations/:id"
              element={<ProtectedRoute element={<OrganizationDetailView />} />}
            />

            {/* Contract Preview route - deprecated in favor of SurveyJS */}
            {/* 
          <Route
            path="/projects/:projectId/contract"
            element={<ProtectedRoute element={<ContractPreview />} />}
          />
          */}

            {/* Contract Builder route */}
            <Route
              path="/projects/:projectId/contract-builder"
              element={<ProtectedRoute element={<ContractFormBuilder />} />}
            />

            {/* Pipeline route for inquiries */}

            {/* Project workspace routes with dynamic IDs */}
            <Route
              path="/app/event/:eventId/workspace/:workspaceId"
              element={<ProtectedRoute element={<ProjectView />} />}
            />
            <Route
              path="/app/event/:eventId/workspace/:workspaceId/activity"
              element={<ProtectedRoute element={<ProjectView />} />}
            />
            <Route
              path="/app/event/:eventId/workspace/:workspaceId/files"
              element={<ProtectedRoute element={<ProjectView />} />}
            />
            <Route
              path="/app/event/:eventId/workspace/:workspaceId/payments"
              element={<ProtectedRoute element={<ProjectView />} />}
            />
            <Route
              path="/app/event/:eventId/workspace/:workspaceId/notes"
              element={<ProtectedRoute element={<ProjectView />} />}
            />
            <Route
              path="/app/event/:eventId/workspace/:workspaceId/details"
              element={<ProtectedRoute element={<ProjectView />} />}
            />

            {/* Form builder routes */}
            <Route
              path="/flow/:formId/edit"
              element={<ProtectedRoute element={<FormBuilder />} />}
            />
            <Route
              path="/form-builder/:formId?"
              element={<ProtectedRoute element={<SurveyJSFormBuilder />} />}
            />

            {/* Public form view route - accessible without authentication */}
            <Route path="/public/:formId" element={<PublicFormView />} />

            {/* Special route for Stripe checkout completion */}
            <Route
              path="/create/checkout_completed=true"
              element={<ProtectedChat />}
            />

            {/* Admin routes */}
            <Route
              path="/admin/migrate-users"
              element={<ProtectedRoute element={<AdminMigration />} />}
            />

            {/* Forms list route */}
            <Route
              path="/forms-list"
              element={<ProtectedRoute element={<FormsList />} />}
            />

            {/* Lead Form Builder route */}
            <Route
              path="/lead-form-builder/:formId?"
              element={<ProtectedRoute element={<LeadFormBuilder />} />}
            />

            {/* Contact Form Builder route */}
            <Route
              path="/contact-form-builder/:formId?"
              element={<ProtectedRoute element={<ContactFormBuilder />} />}
            />

            {/* Questionnaire Form Builder route */}
            <Route
              path="/questionnaire-form-builder/:formId?"
              element={
                <ProtectedRoute element={<QuestionnaireFormBuilder />} />
              }
            />

            {/* Client-restricted route */}
            <Route
              path="/client-restricted"
              element={<ClientRestrictedPage />}
            />

            {/* Catch-all route for unknown paths */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </FacebookPixelProvider>
    </BrowserRouter>
  );
};

// Lazy load components - these will be loaded only when needed
const App = lazy(() => import('./App.tsx'));
const Signup = lazy(() => import('./components/auth/Signup.tsx'));
const Login = lazy(() => import('./components/auth/Login.tsx'));
const Logout = lazy(() => import('./components/auth/Logout.tsx'));
const ForgotPassword = lazy(
  () => import('./components/auth/ForgotPassword.tsx'),
);
const ResetPassword = lazy(() => import('./components/auth/ResetPassword.tsx'));
const Dashboard = lazy(() => import('./components/dashboard/SimpleDashboard'));
const Home = lazy(() => import('./components/Home.tsx'));
const AuthCallback = lazy(() => import('./components/auth/AuthCallback.tsx'));
const DirectAuthCallback = lazy(
  () => import('./components/auth/DirectAuthCallback.tsx'),
);
const OAuthDebugger = lazy(() => import('./components/auth/OAuthDebugger.tsx'));
const Paywall = lazy(() => import('./components/Paywall.tsx'));
const AdminMigration = lazy(() => import('./components/AdminMigration.tsx'));
const FormBuilder = lazy(() => import('./components/FormBuilder.tsx'));
const SurveyJSFormBuilder = lazy(
  () => import('./components/SurveyJSFormBuilder.tsx'),
);
const FormsList = lazy(() => import('./components/FormsList.tsx'));
const PublicFormView = lazy(() => import('./components/PublicFormView.tsx'));
const ProjectView = lazy(() => import('./components/ProjectView.tsx'));
const CalendarPage = lazy(() => import('./components/CalendarPage.tsx'));
const ProjectsList = lazy(() => import('./components/project/list'));
const ProjectDetail = lazy(() => import('./components/project/detail'));
const ClientsPage = lazy(() =>
  import('./components/clients').then((module) => ({
    default: module.ClientsPage,
  })),
);
const ClientDetailView = lazy(() =>
  import('./components/clients').then((module) => ({
    default: module.ClientDetailView,
  })),
);
const ContractPreview = lazy(() => import('./components/ContractPreview.tsx'));
const OrganizationDetailView = lazy(
  () => import('./components/clients/OrganizationDetailView.tsx'),
);
const FilesPage = lazy(() => import('./components/files'));
const LeadFormBuilder = lazy(
  () => import('./components/lead-form/LeadFormBuilder'),
);
const ContactFormBuilder = lazy(
  () => import('./components/contact-form/ContactFormBuilder'),
);
const TasksPage = lazy(
  () => import('./components/dashboard/tasks/TasksPage.tsx'),
);
const ProfilePage = lazy(() => import('./components/profile/ProfilePage'));

// Lazy load legal pages
const PrivacyPolicyPage = lazy(
  () => import('./components/landing/legal/PrivacyPolicyPage.tsx'),
);
const TermsOfServicePage = lazy(
  () => import('./components/landing/legal/TermsOfServicePage.tsx'),
);
const InvitationPage = lazy(
  () => import('./components/invitation/InvitationPage'),
);

// Lazy load onboarding component
const Onboarding = lazy(() => import('./components/auth/Onboarding.tsx'));

// Wrapper for routes that need the sidebar layout
const ProtectedRoute = ({ element }: { element: React.ReactElement }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [userType, setUserType] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const location = useLocation();
  const [layoutProps, setLayoutProps] = useState({}); // For potential future use if Layout needs props from here

  useEffect(() => {
    const fetchUserStatus = async () => {
      setIsLoading(true);
      
      // Check for debug mode
      const debugMode = localStorage.getItem('chatmrr_debug_mode') === 'true';
      
      if (debugMode) {
        setIsAuthenticated(true);
        setUserType('owner');
        setIsLoading(false);
        return;
      }
      
      const user = getCurrentUser();
      
      if (user) {
        setIsAuthenticated(true);
        setUserType('owner'); // Default to owner for now
      } else {
        setIsAuthenticated(false);
        setUserType(null);
      }
      setIsLoading(false);
    };

    fetchUserStatus();
  }, [location.pathname]);

  if (isLoading) {
    return <LoadingFallback />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Simplified - no client restrictions for now
  
  // For chat interface (dashboard), render without layout wrapper for full page experience
  if (location.pathname === '/dashboard') {
    return element;
  }

  return <Layout {...layoutProps}>{element}</Layout>;
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppRoot />
  </StrictMode>,
);
