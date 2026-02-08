import { useState } from 'react';
import { supabase } from '../lib/supabase';

const AdminMigration = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [adminKey, setAdminKey] = useState('');
  const [isAuthorized, setIsAuthorized] = useState(false);

  const authorize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminKey === 'YOUR_ADMIN_PASSWORD') { // Change this to a secure password
      setIsAuthorized(true);
      setError(null);
    } else {
      setError('Invalid admin key');
    }
  };

  const runMigration = async () => {
    setIsLoading(true);
    setError(null);
    setResults(null);

    try {
      // Get current user to verify admin rights
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('You must be logged in to perform this action');
      }

      // 1. Get all users from the auth system
      // For security, we're only allowing this to get users on the front-end
      // with a limited subset of data
      const { data: { users }, error: usersError } = await supabase.rpc('get_users_safe');
      
      if (usersError) {
        throw new Error(`Failed to fetch users: ${usersError.message}`);
      }
      
      // 2. Get all existing profiles
      const { data: existingProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, full_name');
        
      if (profilesError) {
        throw new Error(`Failed to fetch profiles: ${profilesError.message}`);
      }
      
      // Create a map of existing profiles for easier lookup
      const profileMap: Record<string, any> = {};
      existingProfiles.forEach(profile => {
        profileMap[profile.id] = profile;
      });
      
      // 3. Process each user
      let updated = 0;
      let created = 0;
      let skipped = 0;
      const logs: string[] = [];
      
      for (const user of users) {
        const userId = user.id;
        
        // Extract best name from user metadata or email
        const fullName = user.user_metadata?.full_name || 
                        user.user_metadata?.name ||
                        (user.email ? user.email.split('@')[0] : null) ||
                        'User';
        
        if (profileMap[userId]) {
          // Profile exists - check if it needs updating
          if (!profileMap[userId].full_name || profileMap[userId].full_name === 'User') {
            // Update the profile with better name
            const { error: updateError } = await supabase
              .from('profiles')
              .update({ full_name: fullName })
              .eq('id', userId);
              
            if (updateError) {
              logs.push(`Error updating profile for user ${userId}: ${updateError.message}`);
            } else {
              logs.push(`Updated profile for ${fullName} (${userId})`);
              updated++;
            }
          } else {
            skipped++;
          }
        } else {
          // Create new profile
          const { error: insertError } = await supabase
            .from('profiles')
            .insert([{ 
              id: userId, 
              full_name: fullName,
              created_at: new Date()
            }]);
            
          if (insertError) {
            logs.push(`Error creating profile for user ${userId}: ${insertError.message}`);
          } else {
            logs.push(`Created new profile for ${fullName} (${userId})`);
            created++;
          }
        }
      }
      
      setResults({
        totalUsers: users.length,
        existingProfiles: existingProfiles.length,
        updated,
        created,
        skipped,
        logs
      });
      
    } catch (err) {
      console.error('Migration failed:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md p-6 bg-white rounded-lg shadow-md">
          <h1 className="text-2xl font-bold mb-6 text-center">Admin Authorization</h1>
          
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}
          
          <form onSubmit={authorize}>
            <div className="mb-4">
              <label className="block text-gray-700 text-sm font-medium mb-2">
                Admin Key
              </label>
              <input
                type="password"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={adminKey}
                onChange={(e) => setAdminKey(e.target.value)}
                required
              />
            </div>
            
            <button
              type="submit"
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Authorize
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-6">User Profile Migration Tool</h1>
        
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">Migration Control</h2>
          
          <p className="mb-4">
            This tool will update all user profiles to ensure names are correctly displayed in the dashboard.
            It will:
          </p>
          
          <ul className="list-disc pl-6 mb-6">
            <li>Find all users in the system</li>
            <li>Update profiles with missing or generic names</li>
            <li>Create profiles for users who don't have one</li>
          </ul>
          
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}
          
          <button
            onClick={runMigration}
            disabled={isLoading}
            className="bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Running Migration...' : 'Run Migration'}
          </button>
        </div>
        
        {results && (
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Migration Results</h2>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-gray-50 p-4 rounded-md">
                <div className="text-sm text-gray-500">Total Users</div>
                <div className="text-2xl font-semibold">{results.totalUsers}</div>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-md">
                <div className="text-sm text-gray-500">Existing Profiles</div>
                <div className="text-2xl font-semibold">{results.existingProfiles}</div>
              </div>
              
              <div className="bg-green-50 p-4 rounded-md">
                <div className="text-sm text-green-600">Profiles Updated</div>
                <div className="text-2xl font-semibold text-green-700">{results.updated}</div>
              </div>
              
              <div className="bg-blue-50 p-4 rounded-md">
                <div className="text-sm text-blue-600">Profiles Created</div>
                <div className="text-2xl font-semibold text-blue-700">{results.created}</div>
              </div>
              
              <div className="bg-gray-50 p-4 rounded-md">
                <div className="text-sm text-gray-500">Profiles Skipped</div>
                <div className="text-2xl font-semibold">{results.skipped}</div>
              </div>
            </div>
            
            <h3 className="text-lg font-medium mb-2">Logs</h3>
            <div className="bg-gray-100 p-3 rounded-md max-h-60 overflow-y-auto font-mono text-sm">
              {results.logs.map((log: string, index: number) => (
                <div key={index} className="mb-1">
                  {log.includes('Error') ? (
                    <span className="text-red-600">{log}</span>
                  ) : log.includes('Updated') ? (
                    <span className="text-green-600">{log}</span>
                  ) : (
                    <span className="text-blue-600">{log}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminMigration; 