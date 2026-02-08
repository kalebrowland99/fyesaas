import { useState, useEffect } from 'react';
import { GOOGLE_CLIENT_ID, GMAIL_READONLY_SCOPES } from '../../lib/googleApi';

export default function OAuthDebugger() {
  const [selectedRedirectUri, setSelectedRedirectUri] = useState<string>("http://localhost:3002/auth/callback");
  const [port, setPort] = useState<string>(window.location.port);
  const [fullUrl, setFullUrl] = useState<string>("");
  const [errorLogs, setErrorLogs] = useState<string[]>([]);
  const [authHistory, setAuthHistory] = useState<any[]>([]);
  const [tokenInfo, setTokenInfo] = useState<any>(null);
  
  // Possible redirect URIs to try
  const redirectOptions = [
    "http://localhost:3002/auth/callback",
    "http://localhost:3001/auth/callback",
    "http://localhost:3002/auth/direct-callback",
    "http://localhost:3002/oauth-debug/callback",
    window.location.origin + "/auth/callback"
  ];
  
  useEffect(() => {
    // Get current location information
    const currentPort = window.location.port || (window.location.protocol === 'https:' ? '443' : '80');
    const protocol = window.location.protocol;
    const host = window.location.hostname;
    
    setPort(currentPort);
    setFullUrl(window.location.href);
    
    // Check for any error logs in localStorage
    const logs = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('gummybook_')) {
        logs.push(`${key}: ${localStorage.getItem(key)}`);
      }
    }
    setErrorLogs(logs);
    
    // Extract auth history from URL parameters if present
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    const searchParams = new URLSearchParams(window.location.search);
    
    if (hashParams.get('error') || searchParams.get('error')) {
      setAuthHistory([
        {
          timestamp: new Date().toISOString(),
          error: hashParams.get('error') || searchParams.get('error'),
          error_description: hashParams.get('error_description') || searchParams.get('error_description'),
          params: {
            hash: Object.fromEntries(hashParams.entries()),
            search: Object.fromEntries(searchParams.entries())
          }
        }
      ]);
    }
    
    // Try to check token if it exists
    checkExistingToken();
  }, []);
  
  // Add token validation function
  const checkExistingToken = async () => {
    const token = localStorage.getItem("gummybook_google_token");
    if (token) {
      try {
        const response = await fetch(
          `https://www.googleapis.com/oauth2/v1/tokeninfo?access_token=${token}`
        );
        
        if (response.ok) {
          const data = await response.json();
          setTokenInfo(data);
        } else {
          setTokenInfo({ error: "Invalid token", status: response.status });
        }
      } catch (error) {
        console.error("Error checking token:", error);
        setTokenInfo({ error: "Error checking token" });
      }
    }
  };

  const testAuth = (redirectUri: string) => {
    // Save what we're testing
    localStorage.setItem('gummybook_test_redirect', redirectUri);
    localStorage.setItem('gummybook_test_time', new Date().toISOString());
    
    // Create state parameter
    const state = 'debug-' + Math.random().toString(36).substring(2, 8);
    localStorage.setItem('gummybook_oauth_state', state);
    
    // Create auth URL
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.append('client_id', GOOGLE_CLIENT_ID);
    authUrl.searchParams.append('redirect_uri', redirectUri);
    authUrl.searchParams.append('response_type', 'token');
    authUrl.searchParams.append('scope', GMAIL_READONLY_SCOPES.join(' '));
    authUrl.searchParams.append('state', state);
    authUrl.searchParams.append('prompt', 'consent');
    authUrl.searchParams.append('access_type', 'offline');
    authUrl.searchParams.append('include_granted_scopes', 'true');
    
    // Navigate to Google's OAuth page
    window.location.href = authUrl.toString();
  };

  const clearLocalStorage = () => {
    // Clear only gummybook related items
    Object.keys(localStorage)
      .filter(key => key.startsWith('gummybook_'))
      .forEach(key => localStorage.removeItem(key));
    
    // Refresh error logs
    const logs = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('gummybook_')) {
        logs.push(`${key}: ${localStorage.getItem(key)}`);
      }
    }
    setErrorLogs(logs);
    setTokenInfo(null);
  };
  
  // Add function to revoke Google access
  const revokeAccess = async () => {
    const token = localStorage.getItem("gummybook_google_token");
    if (token) {
      try {
        const response = await fetch(
          `https://accounts.google.com/o/oauth2/revoke?token=${token}`,
          { method: "POST" }
        );
        
        if (response.ok) {
          clearLocalStorage();
          alert("Google access successfully revoked");
        } else {
          alert("Failed to revoke access. Please try again or revoke manually.");
        }
      } catch (error) {
        console.error("Error revoking access:", error);
        alert("Error revoking access. Please try manually.");
      }
    } else {
      alert("No token found to revoke");
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow-md max-w-4xl mx-auto my-6">
      <h1 className="text-2xl font-bold mb-4">OAuth Configuration Debugger</h1>
      
      <div className="mb-6 p-4 bg-gray-50 rounded">
        <h2 className="text-lg font-semibold mb-2">Current Environment</h2>
        <p><strong>Current URL:</strong> {fullUrl}</p>
        <p><strong>Port in use:</strong> {port}</p>
        <p><strong>Google Client ID:</strong> {GOOGLE_CLIENT_ID}</p>
        <p><strong>Requested Scopes:</strong></p>
        <ul className="ml-5 list-disc text-sm">
          {GMAIL_READONLY_SCOPES.map((scope, index) => (
            <li key={index}>{scope}</li>
          ))}
        </ul>
      </div>
      
      {/* Token Information Section */}
      <div className="mb-6 p-4 bg-blue-50 rounded">
        <h2 className="text-lg font-semibold mb-2">Current Token Status</h2>
        {tokenInfo ? (
          <div>
            {tokenInfo.error ? (
              <div className="text-red-600">
                <p><strong>Error:</strong> {tokenInfo.error}</p>
                {tokenInfo.status && <p><strong>Status:</strong> {tokenInfo.status}</p>}
              </div>
            ) : (
              <div>
                <p><strong>Token is valid</strong></p>
                <p><strong>Expires in:</strong> {tokenInfo.expires_in} seconds</p>
                <p><strong>Issued to:</strong> {tokenInfo.issued_to}</p>
                <p><strong>User ID:</strong> {tokenInfo.user_id}</p>
                <p><strong>Scopes:</strong> {tokenInfo.scope}</p>
                <div className="mt-2">
                  <button
                    onClick={revokeAccess}
                    className="px-3 py-1 bg-red-500 text-white text-sm rounded hover:bg-red-600"
                  >
                    Revoke Access
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <p>No token information available</p>
        )}
      </div>
      
      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-4">Try Different Redirect URIs</h2>
        <p className="mb-2 text-sm text-gray-600">Select a redirect URI to try with Google OAuth:</p>
        
        <div className="grid grid-cols-1 gap-3 mb-6">
          {redirectOptions.map((uri, index) => (
            <div key={index} className="flex items-center gap-2">
              <input
                type="radio"
                id={`uri-${index}`}
                name="redirectUri"
                checked={selectedRedirectUri === uri}
                onChange={() => setSelectedRedirectUri(uri)}
                className="h-4 w-4 border-gray-300"
              />
              <label htmlFor={`uri-${index}`} className="text-sm font-medium text-gray-700">
                {uri}
              </label>
              <button
                onClick={() => testAuth(uri)}
                className="ml-auto px-3 py-1 bg-blue-500 text-white text-sm rounded hover:bg-blue-600"
              >
                Test This URI
              </button>
            </div>
          ))}
        </div>
        
        <div className="mb-4">
          <label htmlFor="custom-uri" className="block text-sm font-medium text-gray-700 mb-1">
            Or enter a custom redirect URI:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              id="custom-uri"
              value={selectedRedirectUri}
              onChange={(e) => setSelectedRedirectUri(e.target.value)}
              className="flex-1 p-2 border rounded text-sm"
              placeholder="http://example.com/callback"
            />
            <button
              onClick={() => testAuth(selectedRedirectUri)}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
            >
              Test Custom URI
            </button>
          </div>
        </div>
        
        <div className="p-4 bg-gray-50 rounded mb-4">
          <h3 className="font-medium mb-2 text-sm">Auth URL that will be used:</h3>
          <code className="block whitespace-pre-wrap text-xs bg-gray-100 p-2 rounded overflow-x-auto">
            {(() => {
              const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
              authUrl.searchParams.append('client_id', GOOGLE_CLIENT_ID);
              authUrl.searchParams.append('redirect_uri', selectedRedirectUri);
              authUrl.searchParams.append('response_type', 'token');
              authUrl.searchParams.append('scope', GMAIL_READONLY_SCOPES.join(' '));
              authUrl.searchParams.append('state', 'debug-state');
              authUrl.searchParams.append('prompt', 'consent');
              authUrl.searchParams.append('access_type', 'offline');
              authUrl.searchParams.append('include_granted_scopes', 'true');
              return authUrl.toString();
            })()}
          </code>
        </div>
      </div>
      
      <div className="mb-6">
        <h2 className="text-lg font-semibold mb-2">localStorage Debug Information</h2>
        <div className="flex justify-between mb-2">
          <p className="text-sm text-gray-600">{errorLogs.length} gummybook entries found</p>
          <button 
            onClick={clearLocalStorage}
            className="px-2 py-1 bg-red-500 text-white text-xs rounded hover:bg-red-600"
          >
            Clear All gummybook Data
          </button>
        </div>
        <div className="bg-gray-100 p-2 rounded max-h-48 overflow-y-auto text-xs font-mono">
          {errorLogs.length > 0 ? (
            <ul className="list-disc pl-5">
              {errorLogs.map((log, index) => (
                <li key={index} className="mb-1">{log}</li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">No gummybook data in localStorage</p>
          )}
        </div>
      </div>
      
      {authHistory.length > 0 && (
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-2">Authentication History</h2>
          <div className="bg-red-50 border border-red-200 rounded p-3">
            <h3 className="text-red-700 font-medium">Last Error:</h3>
            <pre className="text-xs overflow-x-auto mt-2 bg-white p-2 rounded">
              {JSON.stringify(authHistory[0], null, 2)}
            </pre>
          </div>
        </div>
      )}
      
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
        <h3 className="font-medium text-yellow-800">Troubleshooting Steps:</h3>
        <ol className="list-decimal ml-5 text-sm text-yellow-800">
          <li>If you're seeing <strong>redirect_uri_mismatch</strong> errors, you need to make sure one of these URIs is configured in your Google Cloud Console</li>
          <li>Go to <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" className="underline">Google Cloud Console → APIs & Services → Credentials</a></li>
          <li>Find your OAuth 2.0 Client ID for <strong>{GOOGLE_CLIENT_ID}</strong> and edit it</li>
          <li>Under "Authorized redirect URIs", add <strong>{selectedRedirectUri}</strong></li>
          <li>Save changes and wait a few minutes for them to propagate</li>
          <li>Try each URI option above to see which one works</li>
        </ol>
        
        <h3 className="font-medium text-yellow-800 mt-4">For Insufficient Permissions (403) Errors:</h3>
        <ol className="list-decimal ml-5 text-sm text-yellow-800">
          <li>Make sure Gmail and Calendar APIs are enabled in your <a href="https://console.cloud.google.com/apis/library" target="_blank" rel="noopener noreferrer" className="underline">Google Cloud Console</a></li>
          <li>Revoke previous permissions using the "Revoke Access" button above</li>
          <li>Clear all localStorage data using the button above</li>
          <li>Click "Test This URI" to start a fresh OAuth flow</li>
          <li>When the Google consent screen appears, <strong>carefully check ALL permission boxes</strong></li>
          <li>Make sure your email address is added as a test user in the <a href="https://console.cloud.google.com/apis/credentials/consent" target="_blank" rel="noopener noreferrer" className="underline">OAuth consent screen settings</a></li>
        </ol>
      </div>
    </div>
  );
} 