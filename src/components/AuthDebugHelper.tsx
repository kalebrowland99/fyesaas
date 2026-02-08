import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import Spinner from './common/Spinner';

const AuthDebugHelper: React.FC = () => {
  const [authInfo, setAuthInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Get the current session
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      
      if (sessionError) {
        throw new Error(`Session error: ${sessionError.message}`);
      }
      
      // Try to get user data
      const { data: userData, error: userError } = await supabase.auth.getUser();
      
      if (userError) {
        throw new Error(`User error: ${userError.message}`);
      }
      
      // Try to test RLS by fetching clients
      const { error: clientsError } = await supabase
        .from('clients')
        .select('count')
        .limit(1);
      
      setAuthInfo({
        sessionExists: !!sessionData.session,
        userId: sessionData.session?.user?.id || 'No user ID found',
        userEmail: sessionData.session?.user?.email || 'No email found',
        userMetadata: userData.user?.user_metadata || {},
        rlsTest: clientsError ? `RLS Error: ${clientsError.message}` : 'RLS Test: Success'
      });
    } catch (err: any) {
      setError(err.message || 'An error occurred checking auth status');
      console.error('Auth debug error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshAuth = () => {
    checkAuthStatus();
  };

  return (
    <div className="bg-white rounded-lg p-4 mb-4 border border-gray-200">
      <h2 className="text-lg font-medium mb-2">Authentication Debug Info</h2>
      
      {error && (
        <div className="p-3 mb-3 bg-red-50 text-red-700 rounded-md">
          {error}
        </div>
      )}
      
      {loading ? (
        <div className="text-center p-4">
          <Spinner size="h-5 w-5" />
          <p className="mt-2">Loading auth status...</p>
        </div>
      ) : authInfo ? (
        <div className="space-y-2 text-sm">
          <div className="bg-gray-50 p-3 rounded-md overflow-auto">
            <pre className="text-xs">{JSON.stringify(authInfo, null, 2)}</pre>
          </div>
          
          <div className="mt-3">
            <div className={`p-2 rounded-md ${authInfo.sessionExists ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {authInfo.sessionExists ? '✓ Session is valid' : '✗ No active session found'}
            </div>
            
            <div className="mt-1 p-2 rounded-md bg-blue-50 text-blue-700">
              {authInfo.rlsTest}
            </div>
          </div>
        </div>
      ) : null}
      
      <div className="mt-4">
        <button
          onClick={handleRefreshAuth}
          disabled={loading}
          className="px-4 py-2 text-white bg-blue-600 rounded-md hover:bg-blue-700 flex items-center"
        >
          {loading ? (
            <>
              <Spinner size="h-4 w-4" />
              <span className="ml-2">Checking...</span>
            </>
          ) : (
            'Refresh Auth Status'
          )}
        </button>
      </div>
    </div>
  );
};

export default AuthDebugHelper; 