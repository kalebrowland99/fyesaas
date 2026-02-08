import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { validateToken, storeGoogleTokenForUser } from '../../lib/googleApi';
import Spinner from '../common/Spinner';

// This component handles the direct OAuth callback from Google
export default function DirectAuthCallback() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const handleDirectCallback = async () => {
      setLoading(true);
      
      try {
        console.log("DirectAuthCallback: Processing callback");
        console.log("URL:", window.location.href);
        
        // Tokens are returned in the URL fragment (after #)
        const fragmentParams = new URLSearchParams(window.location.hash.substring(1));
        
        // Check for errors
        const error = fragmentParams.get('error');
        if (error) {
          console.error('Auth error:', error);
          setError(error);
          setLoading(false);
          return;
        }
        
        // Extract access token
        const accessToken = fragmentParams.get('access_token');
        if (!accessToken) {
          console.error('No access token found in response');
          setError('No access token returned. Please try again.');
          setLoading(false);
          return;
        }
        
        console.log("Found access token:", accessToken.substring(0, 15) + "...");
        
        // Verify the state parameter to prevent CSRF attacks
        const state = fragmentParams.get('state');
        const storedState = localStorage.getItem('gummybook_oauth_state');
        
        if (!state || state !== storedState) {
          console.error('State mismatch - possible CSRF attack');
          console.error('Received:', state);
          console.error('Expected:', storedState);
          setError('Security validation failed. Please try again.');
          setLoading(false);
          return;
        }
        
        // Clear the state from localStorage
        localStorage.removeItem('gummybook_oauth_state');
        
        // Validate the token
        const isValid = await validateToken(accessToken);
        if (!isValid) {
          console.error('Token validation failed');
          setError('The provided access token is invalid. Please try again.');
          setLoading(false);
          return;
        }
        
        try {
          // Store the token for future use
          const userId = localStorage.getItem('user_id') || 'unknown';
          const userEmail = localStorage.getItem('user_email') || 'unknown@example.com';
          
          await storeGoogleTokenForUser(userId, accessToken, null, null, null, userEmail);
          console.log("Token stored successfully");
          
          // Redirect to home for auth flow
          navigate('/');
        } catch (storeError) {
          console.error('Error storing token:', storeError);
          setError('Failed to store access token. Please try again.');
          setLoading(false);
        }
      } catch (err) {
        console.error('Error processing callback:', err);
        setError('An unexpected error occurred. Please try again.');
        setLoading(false);
      }
    };

    handleDirectCallback();
  }, [navigate]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <Spinner size="h-16 w-16" />
        <p className="mt-4 text-xl font-medium text-gray-600">Processing authentication...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 p-4">
        <div className="bg-white p-8 rounded-xl shadow-md max-w-md w-full">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Authentication Error</h2>
          <p className="text-gray-700 mb-6">{error}</p>
          <button 
            className="w-full py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            onClick={() => navigate('/')}
          >
            Return to Home
          </button>
        </div>
      </div>
    );
  }

  return null;
} 