import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import SubscriptionManager from '../components/subscription/SubscriptionManager';
import { supabase } from '../lib/supabase';
import Spinner from '../components/common/Spinner';

const SubscriptionPage: React.FC = () => {
  const [subscriptionStatus, setSubscriptionStatus] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSubscriptionStatus = async () => {
      try {
        // First check if user is authenticated
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
          throw new Error(sessionError.message);
        }
        
        if (!sessionData.session) {
          throw new Error('You must be logged in to view subscription details');
        }
        
        // Now get the profile data which includes subscription status
        const { data: profileStatusData, error: profileError } = await supabase
          .rpc('get_my_profile_status');
          
        if (profileError) {
          throw new Error(profileError.message);
        }
        
        if (!profileStatusData || profileStatusData.length === 0) {
          throw new Error('No profile data found');
        }
        
        const profile = profileStatusData[0];
        setSubscriptionStatus(profile.status || 'none');
        
      } catch (err: any) {
        console.error('Error fetching subscription status:', err);
        setError(err.message || 'An error occurred while fetching subscription data');
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchSubscriptionStatus();
  }, []);

  const handleStatusChange = (newStatus: string) => {
    setSubscriptionStatus(newStatus);
  };

  return (
    <Layout>
      <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
        <div className="mb-8">
          <Link to="/create" className="text-indigo-600 hover:text-indigo-800 font-medium flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
            Back to Chat
          </Link>
        </div>
        
        <h1 className="text-3xl font-bold mb-6">Manage Subscription</h1>
        
        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <Spinner size="h-10 w-10" />
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        ) : (
          <>
            <SubscriptionManager 
              status={subscriptionStatus} 
              onStatusChange={handleStatusChange}
            />
            
            <div className="mt-8 bg-gray-50 border border-gray-200 rounded-lg p-6">
              <h2 className="text-lg font-medium mb-4">Need Help?</h2>
              <p className="text-gray-600 mb-4">
                If you have any questions about your subscription or need assistance, our support team is here to help.
              </p>
              <p className="text-gray-900 font-medium">
                support@chatmrr.com
              </p>
            </div>
          </>
        )}
      </div>
    </Layout>
  );
};

export default SubscriptionPage; 