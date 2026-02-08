import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getCurrentUser } from '../lib/firebase';
import Spinner from "./common/Spinner";

const Home = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      setLoading(true);

      try {
        // Check if we have a signout flag in the URL
        const justSignedOut = location.search.includes('signout=true');

        if (justSignedOut) {
          // The user just signed out, go to landing page regardless of session state
          navigate('/landing', { replace: true });
          setLoading(false); // Ensure loading stops
          return;
        }

        // Check for debug mode
        const debugMode = localStorage.getItem('chatmrr_debug_mode') === 'true';
        
        if (debugMode) {
          navigate('/create', { replace: true });
          return;
        }
        
        const user = getCurrentUser();
        
        if (user) {
          // User is authenticated, redirect to create
          console.log("User is authenticated, redirecting to create");
          navigate('/create', { replace: true });
        } else {
          // User is not authenticated, redirect to landing page (App.tsx)
          console.log("User is not authenticated, redirecting to landing");
          navigate('/landing', { replace: true });
        }
      } catch (err) {
        console.error('Authentication check failed:', err);
        navigate('/landing', { replace: true });
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [navigate, location]);

  // Show a simple loading screen while checking authentication
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex flex-col items-center">
          <Spinner size="h-10 w-10" />
          <h2 className="text-xl font-medium text-gray-700 mt-4">Loading ChatMRR...</h2>
        </div>
      </div>
    );
  }

  return null;
};

export default Home; 