import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import Spinner from '../common/Spinner';

interface SubscriptionManagerProps {
  status: string;
  onStatusChange?: (newStatus: string) => void;
}

const SubscriptionManager: React.FC<SubscriptionManagerProps> = ({
  status,
  onStatusChange
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isConfirmingCancel, setIsConfirmingCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState<string>('');
  const navigate = useNavigate();

  // Format the status string for display
  const formatStatus = (status: string) => {
    if (!status) return 'Not subscribed';

    // Convert camelCase or snake_case to Title Case with spaces
    return status
      .replace(/_/g, ' ')
      .replace(/([A-Z])/g, ' $1')
      .replace(/^\w/, c => c.toUpperCase());
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'past_due':
        return 'bg-yellow-100 text-yellow-800';
      case 'unpaid':
        return 'bg-red-100 text-red-800';
      case 'canceled':
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      case 'trial':
        return 'bg-blue-100 text-blue-800';
      case 'presale_early_bird':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-500';
    }
  };

  const handleCancelSubscription = async () => {
    if (!isConfirmingCancel) {
      setIsConfirmingCancel(true);
      return;
    }

    // Validate that reason is provided
    if (!cancelReason.trim()) {
      setError('Please provide a reason for cancellation.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: cancelError } = await supabase.functions.invoke('cancel-subscription', {
        body: { reason: cancelReason.trim() }
      });

      if (cancelError) {
        console.error('Error canceling subscription:', cancelError);
        setError(`Error: ${cancelError.message || 'Could not cancel subscription.'}`);
        setIsLoading(false);
        return;
      }

      // Check for specific error messages from our API
      if (data?.error) {
        console.log('Subscription cancellation response:', data);

        if (data.error.includes('No active subscription found')) {
          setError('You don\'t have an active subscription that can be canceled.');
        } else if (data.error.includes('already canceled')) {
          setError('Your subscription has already been canceled.');
        } else {
          setError(`Error: ${data.error}`);
        }

        setIsLoading(false);
        return;
      }

      // Update UI state
      if (onStatusChange) {
        onStatusChange('canceled');
      }

      // Reset state
      setIsLoading(false);
      setIsConfirmingCancel(false);
      setCancelReason('');

      // Optionally navigate to a confirmation page
      // navigate('/subscription/canceled');
    } catch (err: any) {
      console.error('Subscription cancellation error:', err);
      setError(`Error: ${err.message || 'An unexpected error occurred.'}`);
      setIsLoading(false);
    }
  };

  const handleCancelConfirmation = () => {
    setIsConfirmingCancel(false);
  };

  // Determine if the subscription is active and can be canceled
  const isActive = status === 'active' || status === 'trial' || status === 'past_due';

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
      <h2 className="text-xl font-semibold mb-4">Your Subscription</h2>

      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-gray-600">Status:</span>
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}>
            {formatStatus(status)}
          </span>
        </div>

        <div className="h-px bg-gray-200 my-4"></div>

        {isActive ? (
          <div>
            <p className="text-sm text-gray-600 mb-4">
              You currently have an active subscription. You can cancel at any time, but you'll maintain access until the end of your current billing period.
            </p>

            {isConfirmingCancel ? (
              <div className="bg-red-50 border border-red-200 p-4 rounded-lg mb-4">
                <h3 className="text-red-700 font-medium mb-2">What feature do we need to improve or fix? Our team will fix it in 24 hours!</h3>
                
                <div className="mb-4">
                  <label htmlFor="cancelReason" className="block text-sm font-medium text-gray-700 mb-1">
                    Detailed reason for cancellation: <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="cancelReason"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className={`w-full p-2 border rounded-md ${
                      error && error.includes('reason') 
                        ? 'border-red-300 focus:border-red-500 focus:ring-red-500' 
                        : 'border-gray-300 focus:border-indigo-500 focus:ring-indigo-500'
                    }`}
                    rows={3}
                    placeholder="Tell the founding team what needs improvement in detail"
                    required
                  />
                  {error && error.includes('reason') && (
                    <p className="mt-1 text-sm text-red-600">{error}</p>
                  )}
                </div>
                <div className="flex space-x-3">
                  <button
                    onClick={handleCancelSubscription}
                    className={`py-2 px-4 rounded-lg text-sm font-medium transition-colors ${
                      !cancelReason.trim() || cancelReason.trim().length < 7 || isLoading
                        ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                        : 'bg-red-600 hover:bg-red-700 text-white'
                    }`}
                    disabled={!cancelReason.trim() || cancelReason.trim().length < 7 || isLoading}
                  >
                    {isLoading ? (
                      <div className="flex items-center">
                        <Spinner size="h-4 w-4" />
                        <span className="ml-2">Processing...</span>
                      </div>
                    ) : (
                      'Yes, Cancel Subscription'
                    )}
                  </button>
                  <button
                    onClick={handleCancelConfirmation}
                    className="bg-gray-200 hover:bg-gray-300 text-gray-700 py-2 px-4 rounded-lg text-sm font-medium transition-colors"
                    disabled={isLoading}
                  >
                    Keep Subscription
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={handleCancelSubscription}
                className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 py-2 px-4 rounded-lg text-sm font-medium transition-colors"
                disabled={isLoading}
              >
                Cancel Subscription
              </button>
            )}
          </div>
        ) : status === 'canceled' || status === 'cancelled' ? (
          <div>
            <p className="text-sm text-gray-600">
              Your subscription has been canceled. You'll have access until the end of your current billing period.
            </p>
            <button
              onClick={() => navigate('/dashboard')}
              className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
            >
              Return to Dashboard
            </button>
          </div>
        ) : (
          <div>
            <p className="text-sm text-gray-600">
              You don't currently have an active subscription.
            </p>
            <button
              onClick={() => navigate('/pricing')}
              className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-lg text-sm font-medium transition-colors"
            >
              View Pricing Options
            </button>
          </div>
        )}

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}
      </div>
    </div>
  );
};

export default SubscriptionManager; 