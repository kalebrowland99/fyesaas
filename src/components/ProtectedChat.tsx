import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCurrentUser } from '../lib/firebase';
import { AnimatedAIChat } from './ui/animated-ai-chat';
import Spinner from './common/Spinner';

const ProtectedChat = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      setIsLoading(true);
      
      try {
        // Check for debug mode
        const debugMode = localStorage.getItem('chatmrr_debug_mode') === 'true';
        
        if (debugMode) {
          setIsAuthenticated(true);
          setIsLoading(false);
          return;
        }
        
        const user = getCurrentUser();
        
        if (user) {
          setIsAuthenticated(true);
        } else {
          // User is not authenticated, redirect to landing page
          console.log("User is not authenticated, redirecting to landing");
          navigate('/landing', { replace: true });
          return;
        }
      } catch (err) {
        console.error('Authentication check failed:', err);
        navigate('/landing', { replace: true });
        return;
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, [navigate]);

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="text-center">
          <Spinner size="h-12 w-12" />
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // If authenticated, render the chat component
  if (isAuthenticated) {
    return <AnimatedAIChat />;
  }

  // This should not be reached due to navigation, but just in case
  return null;
};

export default ProtectedChat;
