import React, { useState, useEffect, useMemo } from "react";
import { supabase, getSession } from "../../lib/supabase"; // Adjusted path
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { EmailConnectionPopup } from "./EmailConnectionPopup";
import { PaywallPopup } from "./PaywallPopup";
import { User } from "../../types"; // Adjusted path
import ClientFormModal from "../ClientFormModal"; // Adjusted path
import ProjectFormModal from "../ProjectFormModal"; // Adjusted path
import InvoiceFormModal from "../InvoiceFormModal"; // Adjusted path
import ContractFormModal from "../ContractFormModal"; // Adjusted path
import EventModal from '../EventModal'; // Added import for EventModal
import { CalendarEvent } from '../../hooks/useCalendar'; // Added import for CalendarEvent type
import { createCalendarEvent } from '../../lib/googleApi'; // Added import for createCalendarEvent
import { NotesManager } from './notes';
import { TasksManager, TaskCounter } from './tasks';
import { EmailController } from "./gmail";
import { CalendarController } from "./calendar";
import { PipelineController } from "./pipeline";
import { WorkspaceController } from "./workspace";
import { NotesController } from "./notes";
import { StripeBoardController } from "./stripe-board";
import { DashboardHeader } from "./header";
import { StatsRow } from "./stats";
import { ActivityFeed } from "./activity";
import { StartWithPanel } from "./start-with";
import { LeadsPanel } from "./leads";
import Spinner from "../common/Spinner"; // Added import
import ErrorBoundary from "../common/ErrorBoundary";
import StripeDebugBox from "../debug/StripeDebugBox";

interface DashboardProps {
  pipelineView?: boolean;
  workspaceView?: boolean;
  skipPaywallCheck?: boolean;
}

// Define a simple Project interface based on the schema
interface Project {
  id: string;
  project_name: string;
}

// Define PanelItem structure matching LeadsPanel expectations
interface PanelItem {
  id: string;
  title: string;
  type: string;
  timestamp: string;
  formName?: string;
}

const Dashboard = ({
  pipelineView = false,
  workspaceView = false,
  skipPaywallCheck = false,
}: DashboardProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const params = useParams();
  const [activeTab, setActiveTab] = useState<"all" | "project">("all");
  const [showCalendarPopup, setShowCalendarPopup] = useState(false);
  const [showPaywallPopup, setShowPaywallPopup] = useState(false);
  const [showEmailPopup, setShowEmailPopup] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastText, setToastText] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const [isClientModalOpen, setIsClientModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [isContractModalOpen, setIsContractModalOpen] = useState(false);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isEventModalOpen, setIsEventModalOpen] = useState(false); // Added state for EventModal
  const [isContractFlow, setIsContractFlow] = useState(false);
  const [leadCount, setLeadCount] = useState<number | null>(() => {
    try {
      const savedStats = localStorage.getItem('dashboardStats');
      if (savedStats) {
        const { leadCount } = JSON.parse(savedStats);
        return leadCount !== null ? leadCount : null;
      }
    } catch (e) {
      console.error('Error reading leadCount from localStorage:', e);
    }
    return null;
  });
  const [unreadCount, setUnreadCount] = useState<number>(() => {
    try {
      const savedStats = localStorage.getItem('dashboardStats');
      if (savedStats) {
        const { unreadCount } = JSON.parse(savedStats);
        return unreadCount !== null ? unreadCount : 0;
      }
    } catch (e) {
      console.error('Error reading unreadCount from localStorage:', e);
    }
    return 0;
  });
  const [bookingsValue, setBookingsValue] = useState<number>(() => {
    try {
      const savedStats = localStorage.getItem('dashboardStats');
      if (savedStats) {
        const { bookingsValue } = JSON.parse(savedStats);
        return bookingsValue !== null ? bookingsValue : 0;
      }
    } catch (e) {
      console.error('Error reading bookingsValue from localStorage:', e);
    }
    return 0;
  });
  const [combinedActivityItems, setCombinedActivityItems] = useState<PanelItem[]>([]); // New state for all items
  const [projectActivities, setProjectActivities] = useState<any[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState<boolean>(false);
  const [activitiesError, setActivitiesError] = useState<string | null>(null);
  const [projectsList, setProjectsList] = useState<Project[]>([]); // Added state for projects
  const [subscriptionStatus, setSubscriptionStatus] = useState<string | null>(null); // State for subscription status
  const [trialEndDate, setTrialEndDate] = useState<Date | null>(null); // State for trial end date
  const [statsLoading, setStatsLoading] = useState(true);
  const [taskCount, setTaskCount] = useState<number>(() => {
    try {
      const savedStats = localStorage.getItem('dashboardStats');
      if (savedStats) {
        const { taskCount } = JSON.parse(savedStats);
        return taskCount !== null ? taskCount : 0;
      }
    } catch (e) {
      console.error('Error reading taskCount from localStorage:', e);
    }
    return 0;
  });
  // Add cheat mode state
  const [cheatModeActive, setCheatModeActive] = useState(() => {
    // Check localStorage for persistent cheat mode
    try {
      return localStorage.getItem('gummybook_cheat_mode') === 'true';
    } catch {
      return false;
    }
  });

  // Stripe debug state
  const [stripeConnected, setStripeConnected] = useState<boolean>(false);
  const [showStripeDebug, setShowStripeDebug] = useState<boolean>(false);

  const location = useLocation();

  // Clean up Stripe redirect parameters early to prevent conflicts
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    if (searchParams.get('refresh') === 'true' && searchParams.get('success') === 'true') {
      console.log('Dashboard: Cleaning up Stripe redirect parameters');
      // Clean the URL parameters immediately
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete('refresh');
      newUrl.searchParams.delete('success');
      window.history.replaceState({}, document.title, newUrl.toString());
    }
  }, []);

  // Sync cheat mode state across components
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === 'gummybook_cheat_mode') {
        const newValue = event.newValue === 'true';
        setCheatModeActive(newValue);
        console.log('Dashboard: Cheat mode synced from storage:', newValue);
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Effect to automatically hide toast after a delay
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (showToast && toastText) {
      timer = setTimeout(() => {
        setShowToast(false);
        setToastText(null);
      }, 3000); // Hide after 3 seconds
    }
    return () => {
      clearTimeout(timer);
    };
  }, [showToast, toastText]); // Re-run effect when showToast or toastText changes

  // Keyboard shortcut to toggle Stripe debug box (Ctrl+Shift+D)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.shiftKey && event.key === 'D' && stripeConnected) {
        event.preventDefault();
        setShowStripeDebug(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [stripeConnected]);

  // Handle Stripe connection status changes
  const handleStripeConnectionChange = (connected: boolean) => {
    setStripeConnected(connected);
    // Hide debug box if Stripe gets disconnected
    if (!connected) {
      setShowStripeDebug(false);
    }
  };

  // Load saved stats from localStorage - we can remove this since we're now using
  // localStorage in the initial state
  // useEffect(() => {
  //   try {
  //     const savedStats = localStorage.getItem('dashboardStats');
  //     if (savedStats) {
  //       const { leadCount: savedLeadCount, unreadCount: savedUnreadCount, bookingsValue: savedBookingsValue, taskCount: savedTaskCount } = JSON.parse(savedStats);
        
  //       if (savedLeadCount !== null) setLeadCount(savedLeadCount);
  //       if (savedUnreadCount !== null) setUnreadCount(savedUnreadCount);
  //       if (savedBookingsValue !== null) setBookingsValue(savedBookingsValue);
  //       if (savedTaskCount !== null) setTaskCount(savedTaskCount);
        
  //       console.log('Loaded saved stats from localStorage:', { savedLeadCount, savedUnreadCount, savedBookingsValue, savedTaskCount });
  //     }
  //   } catch (error) {
  //     console.error('Error loading saved stats:', error);
  //   }
  // }, []);

  // Save stats to localStorage when they change, but only if they've been 
  // properly loaded (not default values)
  useEffect(() => {
    // Track if data has been fetched from API
    const hasLeadData = combinedActivityItems.length > 0; // We know real data has been fetched
    const hasUnreadData = unreadCount > 0; // If unreadCount > 0, it's real data
    const hasBookingsData = bookingsValue > 0; // If bookingsValue > 0, it's real data
    const hasTaskData = taskCount > 0; // If taskCount > 0, it's real data
    
    // Only save to localStorage if at least one value is non-zero or we've fetched the data
    if ((leadCount !== null && leadCount > 0) || 
        unreadCount > 0 || 
        bookingsValue > 0 || 
        taskCount > 0 || 
        (!statsLoading && hasLeadData)) {
      
      console.log('Saving real data to localStorage:', { 
        leadCount, 
        unreadCount, 
        bookingsValue, 
        taskCount, 
        statsLoading,
        hasLeadData
      });
      
      try {
        localStorage.setItem('dashboardStats', JSON.stringify({
          leadCount,
          unreadCount,
          bookingsValue,
          taskCount
        }));
      } catch (error) {
        console.error('Error saving stats:', error);
      }
    } else {
      console.log('Skipping localStorage update with potential default values:', {
        leadCount, 
        unreadCount, 
        bookingsValue, 
        taskCount,
        statsLoading,
        hasLeadData
      });
    }
  }, [leadCount, unreadCount, bookingsValue, taskCount, statsLoading, combinedActivityItems.length]);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      // For the payments section, we want to ensure it's fully visible
      if (sectionId === 'payments-section') {
        console.log('Scrolling to payments section');
        
        // Add a small highlight animation to make it obvious
        element.classList.add('bg-yellow-50');
        setTimeout(() => {
          element.classList.remove('bg-yellow-50');
        }, 1500);
        
        // Scroll to slightly above the element for better visibility
        const yOffset = -80; // Adjust based on your header height
        const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
        
        window.scrollTo({
          top: y,
          behavior: "smooth"
        });
      } else {
        // Standard scrolling for other elements
      const elementRect = element.getBoundingClientRect();
      const absoluteElementTop = elementRect.top + window.pageYOffset;
      const middle =
        absoluteElementTop - window.innerHeight / 2 + elementRect.height / 2;

      window.scrollTo({
        top: middle,
        behavior: "smooth",
      });
      }
    }
  };

  const handlePaywallCompleted = () => {
    setShowPaywallPopup(false);
  };

  useEffect(() => {
    const checkSessionAndStatus = async () => {
      if (skipPaywallCheck) {
        console.log("Skipping authentication/profile check for external paywall flow");
        setLoading(false);
        return;
      }

      setLoading(true);

      const searchParams = new URLSearchParams(location.search);
      if (searchParams.get('checkout_completed') === 'true') {
        console.log(">>> Detected checkout_completed=true in URL params");
        console.log("Navigating to clean /dashboard URL...");
        navigate('/dashboard', { replace: true });
      }

      const { data: sessionData, error: sessionError } = await getSession();

      if (sessionError || !sessionData.session) {
        console.error("Error getting session:", sessionError);
        setLoading(false);
        navigate("/login");
        return;
      }

      if (sessionData.session?.user) {
        console.log('[DASHBOARD DEBUG] User session found:', {
          userId: sessionData.session.user.id,
          email: sessionData.session.user.email,
          emailConfirmed: sessionData.session.user.email_confirmed_at,
          provider: sessionData.session.user.app_metadata?.provider,
          identitiesLength: sessionData.session.user.identities?.length
        });

        // Check for onboarding status first
        try {
          const { data: onboardingData, error: onboardingError } = await supabase
            .from('profiles')
            .select('onboarding_completed')
            .eq('id', sessionData.session.user.id)
            .single();
            
          console.log('[DASHBOARD DEBUG] Onboarding check:', {
            onboardingCompleted: onboardingData?.onboarding_completed,
            error: onboardingError?.message
          });
            
          if (!onboardingError && onboardingData && onboardingData.onboarding_completed === false) {
            console.log('[DASHBOARD DEBUG] Redirecting to onboarding...');
            setLoading(false); // Set loading to false before redirecting
            navigate('/onboarding', { replace: true });
            return; // Exit early
          }
        } catch (e) {
          console.error("[DASHBOARD DEBUG] Error checking onboarding status:", e);
        }

        // Fetch profile data
        let profileFullName: string | undefined = undefined;
        let profileAvatarUrl: string | undefined = undefined; // Added for avatar
        try {
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('full_name, email, avatar_url') // Added avatar_url
            .eq('id', sessionData.session.user.id)
            .single();

          if (profileError) {
            console.warn("Error fetching profile for displayName/avatar:", profileError.message);
            // It's okay if profile is not found, we'll use fallbacks
          }
          if (profileData) {
            profileFullName = profileData.full_name;
            // Fix avatar URL if needed - handle both relative and absolute URLs
            if (profileData.avatar_url) {
              console.log("Original avatar URL:", profileData.avatar_url);

              // Store the path directly - we'll use the helper function in the component to render it
              profileAvatarUrl = profileData.avatar_url;
              console.log("Avatar path stored:", profileAvatarUrl);
            }
          }
        } catch (e) {
          console.error("Exception fetching profile:", e);
        }

        const userData: User = {
          id: sessionData.session.user.id,
          email: sessionData.session.user.email || "",
          displayName: profileFullName || sessionData.session.user.user_metadata?.full_name || sessionData.session.user.email,
          avatarUrl: profileAvatarUrl, // Pass avatarUrl
          app_metadata: sessionData.session.user.app_metadata || {},
          user_metadata: sessionData.session.user.user_metadata || {},
          aud: sessionData.session.user.aud || "",
          created_at: sessionData.session.user.created_at || "",
        };
        setUser(userData);

        try {
          const { data: profileStatusData, error: profileError } = await supabase
            .rpc('get_my_profile_status');

          if (profileError) {
            console.error("Error fetching profile status via RPC:", profileError);
          } else if (profileStatusData && profileStatusData.length > 0) {
            const profile = profileStatusData[0];
            const status = profile.status;
            const trialEnd = profile.trial_end ? new Date(profile.trial_end) : null;

            setSubscriptionStatus(status); // Set state
            setTrialEndDate(trialEnd); // Set state

            const now = new Date();

            const hasDirectAccess = status === 'active' || (status === 'trial' && trialEnd && now < trialEnd);
            const isPresaleUser = status === 'presale_early_bird';

            if (hasDirectAccess) {
              console.log(`DB Check: Access GRANTED. Status: ${status}, Trial End: ${trialEnd}`);
            } else {
              console.log(`DB Check: Access DENIED or DEFERRED. Status: ${status}, IsPresale: ${isPresaleUser}`);
            }
          } else {
            console.log("DB Check: Profile status not found for user. Showing paywall.");
          }
        } catch (rpcError) {
          console.error("RPC call to get_my_profile_status failed:", rpcError);
        }

        console.log("Checking for OAuth response in URL and session...");
        console.log("Current URL:", window.location.href);

        const urlParams = new URLSearchParams(window.location.search);
        const provider = urlParams.get("provider");
        let accessToken = urlParams.get("access_token");

        console.log(
          "All URL parameters:",
          Object.fromEntries(urlParams.entries())
        );

        if (accessToken) {
          try {
            console.log(
              "Found access_token in URL params (before decode):",
              accessToken.substring(0, 15) + "..."
            );
            accessToken = decodeURIComponent(accessToken);
            console.log(
              "Decoded access_token:",
              accessToken.substring(0, 15) + "..."
            );
          } catch (e) {
            console.error("Error decoding access token:", e);
          }
        } else {
          console.log("No access_token found in URL params");
        }

        // Check if token is in session
        console.log("Session data:", {
          session: !!sessionData.session,
          hasProviderToken: !!sessionData.session.provider_token,
          providerRefreshToken: !!sessionData.session.refresh_token,
          providerTokenLength: sessionData.session.provider_token?.length || 0,
          hasAccessToken: !!sessionData.session.access_token,
          user: {
            id: sessionData.session.user.id,
            email: sessionData.session.user.email,
          },
        });

        // Get token from session metadata if not in URL
        if (!accessToken && sessionData.session.provider_token) {
          accessToken = sessionData.session.provider_token;
          console.log(
            "Using provider_token from session:",
            accessToken ? accessToken.substring(0, 15) + "..." : "undefined"
          );
        } else if (!accessToken) {
          console.log("No provider_token found in session");
        }

        // Last resort - check localStorage if we still don't have a token
        if (!accessToken) {
          try {
            const savedToken = localStorage.getItem("gummybook_google_token");
            if (savedToken) {
              console.log("Found token in localStorage");
              accessToken = savedToken;
            }
          } catch (e) {
            console.error("Error accessing localStorage:", e);
          }
        }

        console.log("OAuth session/token check:", {
          provider,
          hasAccessToken: !!accessToken,
          accessTokenLength: accessToken?.length || 0,
          email: sessionData.session.user.email, // Use sessionData
        });

        // Clean up query parameters
        window.history.replaceState(
          {},
          document.title,
          window.location.pathname
        );
      } else { // No sessionData.session.user
        console.log("No active session user found, redirecting to login.");
        setLoading(false); // Stop loading before navigate
        navigate("/login");
        return; // Explicit return
      }
      setLoading(false);
    };

    checkSessionAndStatus();
  }, [skipPaywallCheck, location, navigate]);

  // Navigate to the Contract Builder flow
  const goToContractBuilder = () => {
    setIsContractModalOpen(true);
  };

  // Format relative time for notes and activities
  const formatDate = (format: string = 'default'): string => {
    const now = new Date();

    switch (format) {
      case 'time':
        return now.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });

      case 'date':
        return now.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });

      case 'full':
        return now.toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });

      case 'banner':
        return now.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric'
        });

      case 'default':
      default:
        return now.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric'
        });
    }
  };

  const formatDateForFeed = formatDate;

  // Fetch user's projects
  useEffect(() => {
    const fetchProjects = async () => {
      if (!user?.id) {
        setProjectsList([]);
        return;
      }
      try {
        const { data, error } = await supabase
          .from('projects')
          .select('id, project_name')
          .eq('user_id', user.id)
          .order('project_name', { ascending: true });

        if (error) {
          throw error;
        }
        setProjectsList(data || []);
      } catch (error: any) {
        console.error("Error fetching projects:", error.message);
        setToastText({ type: 'error', message: 'Could not load your projects.' });
        setShowToast(true);
        setProjectsList([]);
      }
    };

    fetchProjects();
  }, [user]); // Re-run when user changes

  // Fetch recent project activities
  useEffect(() => {
    const fetchActivities = async () => {
      if (!user?.id) {
        setProjectActivities([]);
        return;
      }

      setActivitiesLoading(true);
      setActivitiesError(null);

      try {
        // Step 1: Get projects for the current user
        const { data: projectsData, error: projectsError } = await supabase
          .from('projects') // Assuming 'projects' table exists
          .select('id')
          .eq('user_id', user.id);

        if (projectsError) {
          console.error("Error fetching projects:", projectsError);
          throw new Error('Could not fetch user projects.');
        }

        if (!projectsData || projectsData.length === 0) {
          console.log("User has no projects.");
          setProjectActivities([]);
          setActivitiesLoading(false);
          return;
        }

        const projectIds = projectsData.map(p => p.id);

        // Step 2: Get recent activities for those projects
        const { data: activitiesData, error: activitiesError } = await supabase
          .from('project_activities')
          .select('id, created_at, activity_type, description, project_id, is_private') // Add other fields as needed
          .in('project_id', projectIds)
          .order('created_at', { ascending: false })
          .limit(10); // Limit to recent activities

        if (activitiesError) {
          console.error("Error fetching activities:", activitiesError);
          throw new Error('Could not fetch project activities.');
        }

        setProjectActivities(activitiesData || []);

      } catch (error: any) {
        console.error("Activity fetch failed:", error);
        setActivitiesError(error.message || 'Failed to load activities');
        setProjectActivities([]);
      } finally {
        setActivitiesLoading(false);
      }
    };

    fetchActivities();

  }, [user]);

  // Combined data fetching for LeadsPanel (now ActivityPanel)
  useEffect(() => {
    const fetchPanelData = async () => {
      if (!user?.id) {
        setCombinedActivityItems([]); // Clear combined list
        setLeadCount(0); // Also set leadCount based on this panel's data
        setStatsLoading(false); // Ensure loading is false if no user
        return;
      }
      
      setStatsLoading(true); // Start loading before fetching panel data

      const MAX_ITEMS_PER_TYPE = 5; 
      const TOTAL_PANEL_ITEMS = 7; 
      let allFetchedItems: PanelItem[] = [];

      try {
        // 1. Fetch Recent Form Submissions (all types)
        const { data: submissionsData, error: submissionsError } = await supabase
          .from('form_submissions')
          .select(`
            id,
            created_at,
            submission_data,
            forms ( name, form_type )
          `)
          .eq('user_id', user.id) 
          .order('created_at', { ascending: false })
          .limit(MAX_ITEMS_PER_TYPE);

        if (submissionsError) {
          console.error('Error fetching form submissions:', submissionsError);
        }
        const fetchedFormSubmissions = (submissionsData || []).map(sub => {
          const formDetails = sub.forms as { name?: string; form_type?: string } | undefined;
          let displayName = 'Submission';
          if (sub.submission_data?.name) displayName = sub.submission_data.name;
          else if (sub.submission_data?.firstName) displayName = sub.submission_data.firstName;
          else if (sub.submission_data?.email) displayName = sub.submission_data.email;
          else displayName = `${formDetails?.name || 'Form'} Submission (${sub.id.substring(0, 6)})`;
          return {
            id: sub.id,
            title: displayName,
            type: formDetails?.form_type || 'Form',
            formName: formDetails?.name || 'Unknown Form',
            timestamp: sub.created_at,
          };
        });
        allFetchedItems = [...allFetchedItems, ...fetchedFormSubmissions];

        // 2. Fetch Recent Projects
        const { data: projectsData, error: projectsError } = await supabase
          .from('projects')
          .select('id, project_name, created_at')
          .eq('user_id', user.id) 
          .order('created_at', { ascending: false })
          .limit(MAX_ITEMS_PER_TYPE);

        if (projectsError) {
          console.error('Error fetching projects:', projectsError);
        }
        const fetchedRecentProjects = (projectsData || []).map(proj => ({
          id: proj.id,
          title: proj.project_name,
          type: 'Project',
          timestamp: proj.created_at,
        }));
        allFetchedItems = [...allFetchedItems, ...fetchedRecentProjects];

        // 3. Fetch Recent Clients
        const { data: clientsData, error: clientsError } = await supabase
          .from('clients')
          .select('id, full_name, email, created_at')
          .eq('user_id', user.id) 
          .order('created_at', { ascending: false })
          .limit(MAX_ITEMS_PER_TYPE);

        if (clientsError) {
          console.error('Error fetching clients:', clientsError);
        }
        const fetchedRecentClients = (clientsData || []).map(client => ({
          id: client.id,
          title: client.full_name || client.email,
          type: 'Client',
          timestamp: client.created_at,
        }));
        allFetchedItems = [...allFetchedItems, ...fetchedRecentClients];

        // Sort all items by timestamp descending
        allFetchedItems.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        const limitedItems = allFetchedItems.slice(0, TOTAL_PANEL_ITEMS);
        setCombinedActivityItems(limitedItems);
        setLeadCount(limitedItems.length); // Update leadCount with the length of items in the panel
        console.log('[fetchPanelData] Set lead/activity count to:', limitedItems.length);

      } catch (error) {
        console.error('Error fetching panel data:', error);
        setToastText({ type: 'error', message: 'Could not load activity panel data.' });
        setShowToast(true);
        setLeadCount(0); // Set to 0 on error
      } finally {
        setStatsLoading(false); // Stop loading after fetching panel data
        console.log('[fetchPanelData] Finished.');
      }
    };

    fetchPanelData();
  }, [user]); // Re-run when user changes

  const handleOpenNonStripeInvoiceModal = () => { // Example if there's a non-stripe invoice
    setIsInvoiceModalOpen(true); // This now controls a generic modal state
  };

  const handleOpenEventModal = () => {
    setIsEventModalOpen(true);
  };

  const handleCloseEventModal = () => {
    setIsEventModalOpen(false);
  };

  const handleEventModalSubmit = async (eventData: Omit<CalendarEvent, "id"> & { projectId?: string }) => {
    try {
      if (!eventData.summary?.trim()) {
        setToastText({ type: 'error', message: 'Event title is required.' });
        setShowToast(true);
        return;
      }
      if (!eventData.start?.dateTime && !eventData.start?.date) {
        setToastText({ type: 'error', message: 'Invalid event start date/time.' });
        setShowToast(true);
        return;
      }
      if (!eventData.end?.dateTime && !eventData.end?.date) {
        setToastText({ type: 'error', message: 'Invalid event end date/time.' });
        setShowToast(true);
        return;
      }

      setToastText({ type: 'info', message: 'Creating meeting...' });
      setShowToast(true);

      // You might want to include projectId in the event description or pass it separately
      // For example, if createCalendarEvent is adapted:
      // await createCalendarEvent(eventData, eventData.projectId);
      // Or modify eventData.description:
      let finalEventData = { ...eventData };
      if (eventData.projectId) {
        const selectedProject = projectsList.find(p => p.id === eventData.projectId);
        const projectText = selectedProject ? ` (Project: ${selectedProject.project_name})` : '';
        finalEventData.description = `${eventData.description || ''}${projectText}`.trim();
      }

      await createCalendarEvent(finalEventData);

      setToastText({ type: 'success', message: 'Meeting created successfully! Redirecting to calendar...' });
      setShowToast(true);

      setIsEventModalOpen(false);
      setTimeout(() => {
        navigate('/calendar');
      }, 1500);

    } catch (error: any) {
      console.error("Error creating meeting from dashboard:", error);
      let errorMessage = "Failed to create meeting. Please try again.";
      if (error.message && (error.message.toLowerCase().includes("token") || error.message.toLowerCase().includes("auth") || error.message.toLowerCase().includes("access"))) {
        errorMessage = "Failed to create meeting. Please ensure your Google Calendar is connected and try again.";
        // Consider showing CalendarConnectionPopup if an auth/token error is detected
        // setShowCalendarPopup(true);
      } else if (error.message) {
        errorMessage = error.message;
      }
      setToastText({ type: 'error', message: errorMessage });
      setShowToast(true);
    }
  };

  // Add key combination detection for Command+J+K
  useEffect(() => {
    const keysPressed = new Set<string>();
    
    const handleKeyDown = (event: KeyboardEvent) => {
      keysPressed.add(event.key.toLowerCase());
      
      // Check for Command+J+K combination
      const hasCmd = event.metaKey || event.ctrlKey; // metaKey for Mac, ctrlKey for Windows/Linux
      const hasJ = keysPressed.has('j');
      const hasK = keysPressed.has('k');
      
      if (hasCmd && hasJ && hasK) {
        // Toggle cheat mode
        const newCheatModeState = !cheatModeActive;
        setCheatModeActive(newCheatModeState);
        
        if (newCheatModeState) {
          console.log('🎉 Cheat mode activated! Paywalls disabled.');
          setShowPaywallPopup(false);
          setToastText({ type: 'success', message: '🎉 Cheat mode activated! Paywalls disabled.' });
        } else {
          console.log('🔒 Cheat mode deactivated! Paywalls enabled.');
          setToastText({ type: 'info', message: '🔒 Cheat mode deactivated! Paywalls enabled.' });
        }
        
        // Persist cheat mode state in localStorage
        try {
          localStorage.setItem('gummybook_cheat_mode', newCheatModeState.toString());
        } catch (e) {
          console.error('Failed to save cheat mode to localStorage:', e);
        }
        
        setShowToast(true);
        
        // Prevent default behavior
        event.preventDefault();
      }
    };
    
    const handleKeyUp = (event: KeyboardEvent) => {
      keysPressed.delete(event.key.toLowerCase());
    };
    
    // Clear all keys when window loses focus
    const handleBlur = () => {
      keysPressed.clear();
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [cheatModeActive]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex flex-col items-center">
          <Spinner size="h-10 w-10" />
          <span className="text-xl font-medium text-gray-700 mt-4">
            Loading your account...
          </span>
        </div>
      </div>
    );
  }

  // Render pipeline view if pipelineView prop is true
  if (pipelineView) {
    return (
      <PipelineController
        user={user}
        leadCount={leadCount}
        leadSubmissions={combinedActivityItems}
      />
    );
  }

  // Render workspace view if workspaceView prop is true
  if (workspaceView) {
    const workspaceTab = params.tab; // Make sure params is defined if used here

    return (
      <WorkspaceController
        user={user}
      // tab={workspaceTab} // tab prop might not be expected by WorkspaceController
      />
    );
  }

  return (
    <div className={`min-h-screen bg-gray-50 ${pipelineView ? 'overflow-hidden' : ''}`}>
      <DashboardHeader
        user={user}
        formattedDate={formatDate('banner')}
        subscriptionStatus={subscriptionStatus}
        trialEndDate={trialEndDate}
      />

      <div className="px-3 sm:px-6 flex-1 bg-gray-50 overflow-visible scroll-smooth">
        <StatsRow
          leadCount={leadCount}
          userId={user?.id}
          scrollToSection={scrollToSection}
          unreadMessageCount={unreadCount}
          bookingsValue={bookingsValue}
          isLoading={statsLoading}
          taskCount={taskCount}
          onTaskCountChange={setTaskCount}
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
          <StartWithPanel
            onNewContactClick={() => setIsClientModalOpen(true)}
            onNewProjectClick={() => setIsProjectModalOpen(true)}
            onNewInvoiceClick={() => setIsInvoiceModalOpen(true)}
            onNewContractClick={goToContractBuilder}
            onNewMeetingClick={handleOpenEventModal}
          />
          <LeadsPanel activityItems={combinedActivityItems} />
          <CalendarController
            setToastText={setToastText}
            setShowToast={setShowToast}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
          <ActivityFeed
            activities={projectActivities}
            isLoading={activitiesLoading}
            error={activitiesError}
            formatDate={formatDateForFeed}
          />
          <EmailController
            setShowEmailPopup={setShowEmailPopup}
            showEmailPopup={showEmailPopup}
            setToastText={setToastText}
            setShowToast={setShowToast}
            onUnreadCountChange={(count) => {
              setUnreadCount(count);
              setStatsLoading(false);
            }}
          />
          {/* The third column in this row from the original image seems to be empty or was for a component not present in the final code snippet */}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-6">
          <NotesManager userId={user?.id} />
          <TasksManager userId={user?.id} />
        </div>

        <ErrorBoundary fallback={
          <div className="bg-white rounded-lg shadow p-6 text-center">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Payment Dashboard Unavailable</h3>
            <p className="text-gray-600 text-sm">There was an issue loading the payment dashboard. Please refresh the page.</p>
          </div>
        }>
          <StripeBoardController
            userId={user?.id}
            setToastText={setToastText}
            setShowToast={setShowToast}
            setIsInvoiceModalOpen={setIsInvoiceModalOpen}
            onBookingsValueChange={(value) => {
              setBookingsValue(value);
              setStatsLoading(false);
            }}
            onStripeConnectionChange={handleStripeConnectionChange}
          />
        </ErrorBoundary>
      </div>

      <AnimatePresence>
        {showPaywallPopup && !cheatModeActive && <PaywallPopup onClose={handlePaywallCompleted} />}
      </AnimatePresence>

      <AnimatePresence>
        {showEmailPopup && <EmailConnectionPopup onClose={() => setShowEmailPopup(false)} />}
      </AnimatePresence>

      <NotesController userId={user?.id} />

      {showToast && (
        <motion.div // Added motion.div for consistency with other AnimatePresence usage
          initial={{ opacity: 0, y: 50, scale: 0.3 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.5 }}
          transition={{ duration: 0.3 }}
          className={`fixed bottom-4 right-4 px-4 py-2 rounded-lg shadow-lg z-50 ${toastText?.type === 'success' ? 'bg-green-600' : toastText?.type === 'error' ? 'bg-red-600' : 'bg-blue-600'} text-white`}
        >
          {toastText?.message}
        </motion.div>
      )}

      <ClientFormModal
        isOpen={isClientModalOpen}
        onClose={() => setIsClientModalOpen(false)}
        // Assuming onSuccess is the correct prop based on previous fixes for ClientFormModal
        onSuccess={() => {
          setIsClientModalOpen(false); // Close modal on success
          setShowToast(true);
          setToastText({ type: 'success', message: 'Client action successful!' });
        }}
      />
      <ProjectFormModal
        isOpen={isProjectModalOpen}
        onClose={() => { setIsProjectModalOpen(false); setIsContractFlow(false); }}
        // Assuming onSuccess is the correct prop
        onSuccess={(projectId?: string) => {
          setIsProjectModalOpen(false);
          setIsContractFlow(false);
          setShowToast(true);
          setToastText({ type: 'success', message: projectId ? 'Project saved!' : 'Project action successful!' });
        }}
        fromContractFlow={isContractFlow}
      />
      <InvoiceFormModal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
      // userId prop was removed based on prior analysis
      />
      <ContractFormModal
        isOpen={isContractModalOpen}
        onClose={() => setIsContractModalOpen(false)}
        // Assuming onSuccess is the correct prop
        onSuccess={() => {
          setIsContractModalOpen(false);
          setShowToast(true);
          setToastText({ type: 'success', message: 'Contract flow action successful!' });
        }}
      // userId, isContractFlow, setIsContractFlow removed based on prior analysis
      />
      {isEventModalOpen && (
        <EventModal
          isOpen={isEventModalOpen}
          onClose={handleCloseEventModal}
          onSubmit={handleEventModalSubmit}
          selectedDate={new Date()} // For a new event, pass current date
          projects={projectsList} // Pass projects to the modal
        // event prop can be omitted if EventModal handles undefined for new events
        />
      )}

      {/* Stripe Debug Box */}
      {stripeConnected && (
        <>
          {/* Debug toggle button */}
          <button
            onClick={() => setShowStripeDebug(!showStripeDebug)}
            className={`fixed bottom-4 left-4 z-40 px-3 py-2 text-xs font-medium rounded-lg shadow-lg transition-all duration-200 ${
              showStripeDebug 
                ? 'bg-red-600 hover:bg-red-700 text-white' 
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
            title="Toggle Stripe Debug Box (Ctrl+Shift+D)"
          >
            {showStripeDebug ? '🔧 Hide Debug' : '🔧 Debug'}
          </button>
          
          {/* Debug Box */}
          <StripeDebugBox 
            userId={user?.id || ''} 
            isVisible={showStripeDebug}
          />
        </>
      )}
    </div>
  );
};

export default Dashboard;