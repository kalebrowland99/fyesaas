import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Key, CheckCircle, AlertCircle, Trash2, ChevronRight, ChevronLeft, Info } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface StripeApiKeySetupProps {
  onConnectionChange?: (connected: boolean) => void;
  currentUser?: any; // Firebase user object
}

interface ApiKeyData {
  publishable_key: string;
  secret_key: string;
  is_test_mode: boolean;
  account_name?: string;
  connected_at: string;
}

export const StripeApiKeySetup: React.FC<StripeApiKeySetupProps> = ({ onConnectionChange, currentUser }) => {
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [publishableKey, setPublishableKey] = useState('');
  const [secretKey, setSecretKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [existingConnection, setExistingConnection] = useState<ApiKeyData | null>(null);
  const [validating, setValidating] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showApiKeyInfo, setShowApiKeyInfo] = useState(false);

  // Navigation functions
  const nextSlide = () => {
    if (currentSlide < 2) { // We have 3 slides (0, 1, 2)
      setCurrentSlide(currentSlide + 1);
    }
  };

  const prevSlide = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const canProceed = () => {
    if (currentSlide === 0) return true; // Security info slide
    if (currentSlide === 1) return publishableKey.trim() !== ''; // Publishable key slide
    if (currentSlide === 2) return secretKey.trim() !== ''; // Secret key slide
    return false;
  };

  // Load existing connection on mount
  useEffect(() => {
    if (currentUser?.uid) {
      loadExistingConnection();
    }
  }, [currentUser]);

  const loadExistingConnection = async () => {
    if (!currentUser?.uid) {
      console.log('No user ID available for loading connection');
      return;
    }

    try {
      console.log('Loading connection for user:', currentUser.uid);
      const response = await fetch(`http://localhost:3001/api/stripe/api-keys/${currentUser.uid}`);
      if (response.ok) {
        const data = await response.json();
        setExistingConnection(data);
        onConnectionChange?.(true);
      }
    } catch (err) {
      console.log('No existing connection found');
    }
  };

  const validateApiKeys = async (pubKey: string, secKey: string) => {
    setValidating(true);
    setError(null);

    try {
      console.log('🔍 [VALIDATE] Fetching account data from Stripe...');
      const response = await fetch('http://localhost:3001/api/stripe/validate-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          publishable_key: pubKey,
          secret_key: secKey
        })
      });

      const result = await response.json();
      
      if (!response.ok) {
        console.error('❌ [VALIDATE] Stripe API validation failed:', result.error);
        throw new Error(result.error || 'Invalid API keys');
      }

      console.log('✅ [VALIDATE] Successfully fetched account data from Stripe');
      console.log('📊 [VALIDATE] Account details:', {
        id: result.account?.id,
        name: result.account?.business_profile?.name,
        country: result.account?.country,
        test_mode: pubKey.includes('test')
      });

      return result;
    } catch (err: any) {
      console.error('❌ [VALIDATE] Failed to fetch from Stripe:', err.message);
      throw new Error(err.message || 'Failed to fetch account data from Stripe');
    } finally {
      setValidating(false);
    }
  };

  const saveApiKeys = async () => {
    if (!currentUser?.uid) {
      setError('Authentication required. Please refresh the page and try again.');
      return;
    }

    if (!publishableKey || !secretKey) {
      setError('Please enter both publishable and secret keys');
      return;
    }

    // Basic format validation
    if (!publishableKey.startsWith('pk_')) {
      setError('Publishable key must start with "pk_"');
      return;
    }

    if (!secretKey.startsWith('sk_')) {
      setError('Secret key must start with "sk_"');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      // Step 1: Fetch and validate keys first (this is the primary action)
      console.log('🔍 [STRIPE] Step 1: Fetching and validating API keys...');
      setLoading(true); // Show "Connecting..." state
      
      const validation = await validateApiKeys(publishableKey, secretKey);
      console.log('✅ [STRIPE] Step 1 Complete: Keys validated successfully');
      console.log('📊 [STRIPE] Account info:', validation.account);

      // Step 2: Save the validated keys to our database
      console.log('💾 [STRIPE] Step 2: Saving validated keys to database...');
      const response = await fetch('http://localhost:3001/api/stripe/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.uid,
          publishable_key: publishableKey,
          secret_key: secretKey,
          account_info: validation.account
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save API keys');
      }

      console.log('✅ [STRIPE] Step 2 Complete: Keys saved to database');
      
      // Step 3: Immediately fetch analytics data after successful connection
      console.log('📊 [STRIPE] Step 3: Fetching analytics data...');
      try {
        const analyticsResponse = await fetch(`http://localhost:3001/api/stripe/analytics-apikey/${currentUser.uid}`);
        if (analyticsResponse.ok) {
          const analyticsData = await analyticsResponse.json();
          console.log('✅ [STRIPE] Analytics data fetched successfully:', Object.keys(analyticsData || {}));
        } else {
          console.warn('⚠️ [STRIPE] Analytics fetch failed, but connection still successful');
        }
      } catch (analyticsError) {
        console.warn('⚠️ [STRIPE] Analytics fetch error:', analyticsError);
        // Don't fail the connection if analytics fetch fails
      }

      setSuccess(`✅ Connected to ${validation.account.business_profile?.name || validation.account.id} (${validation.account.country})`);
      setPublishableKey('');
      setSecretKey('');
      
      // Step 4: Reload connection data to confirm everything is working
      console.log('🔄 [STRIPE] Step 4: Reloading connection data...');
      await loadExistingConnection();
      onConnectionChange?.(true);
      console.log('✅ [STRIPE] Connection process complete!');

    } catch (err: any) {
      console.error('❌ [STRIPE] Connection failed:', err.message);
      setError(`Failed to connect: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const removeConnection = async () => {
    if (!currentUser || !existingConnection) return;

    if (!confirm('Are you sure you want to remove your Stripe connection?')) return;

    setLoading(true);
    try {
      const response = await fetch(`http://localhost:3001/api/stripe/api-keys/${currentUser.uid}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error('Failed to remove connection');
      }

      setExistingConnection(null);
      setSuccess('✅ Stripe connection removed');
      onConnectionChange?.(false);

    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const testConnection = async () => {
    if (!existingConnection) return;

    setValidating(true);
    try {
      const response = await fetch(`http://localhost:3001/api/stripe/test-connection/${currentUser?.uid}`);
      const result = await response.json();

      if (response.ok) {
        setSuccess(`✅ Connection test successful! Found ${result.charges_count} charges, ${result.customers_count} customers`);
      } else {
        setError(`❌ Connection test failed: ${result.error}`);
      }
    } catch (err: any) {
      setError(`❌ Connection test failed: ${err.message}`);
    } finally {
      setValidating(false);
    }
  };

  // Debug logging
  console.log('🔍 [API KEY SETUP] Current user:', currentUser);
  console.log('🔍 [API KEY SETUP] User UID:', currentUser?.uid);
  console.log('🔍 [API KEY SETUP] Existing connection:', existingConnection);

  // Show loading state if no user is provided
  if (!currentUser) {
    return (
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <div className="flex items-center gap-3">
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
          <p className="text-blue-800">Loading authentication...</p>
        </div>
      </div>
    );
  }

  // Show error if user doesn't have UID
  if (!currentUser.uid) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-red-600" />
          <div>
            <p className="text-red-800 font-medium">Authentication Error</p>
            <p className="text-red-700 text-sm">Please refresh the page and try again.</p>
          </div>
        </div>
      </div>
    );
  }

  if (existingConnection) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6 text-green-600" />
            <h3 className="text-lg font-semibold text-gray-900">Stripe Connected</h3>
          </div>
          <button
            onClick={removeConnection}
            disabled={loading}
            className="text-red-600 hover:text-red-700 p-2 rounded-lg hover:bg-red-50 disabled:opacity-50"
            title="Remove connection"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Account:</span>
            <span className="font-medium">{existingConnection.account_name || 'Stripe Account'}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Mode:</span>
            <span className={`font-medium ${existingConnection.is_test_mode ? 'text-orange-600' : 'text-green-600'}`}>
              {existingConnection.is_test_mode ? 'Test Mode' : 'Live Mode'}
            </span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Connected:</span>
            <span className="font-medium">{new Date(existingConnection.connected_at).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="space-y-3">
          <button
            onClick={testConnection}
            disabled={validating}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {validating ? '🔄 Testing Connection...' : '🧪 Test Connection'}
          </button>

          <button
            onClick={removeConnection}
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-700 text-white py-2 px-4 rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '🔄 Disconnecting...' : '🔌 Disconnect Stripe Account'}
          </button>
        </div>

        {success && (
          <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800 text-sm">{success}</p>
          </div>
        )}

        {error && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}
      </div>
    );
  }

  const slides = [
    // Slide 0: Security Info
    {
      title: "Secure Connection",
      content: (
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">Secure Connection</h2>
            <div className="w-7 h-7 bg-green-100 rounded-full flex items-center justify-center">
              <Key className="w-3.5 h-3.5 text-green-600" />
            </div>
          </div>
          <div className="text-center">
            <p className="text-gray-600 text-sm mb-6">Keys encrypted & stored securely</p>
            <button
              onClick={nextSlide}
              className="w-8 h-8 bg-[#533AFD] text-white rounded-lg flex items-center justify-center hover:bg-[#4529E8] mx-auto"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )
    },
    // Slide 1: Publishable Key
    {
      title: "Publishable Key",
      content: (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Publishable Key</h2>
            <button
              onClick={() => setShowApiKeyInfo(!showApiKeyInfo)}
              className="w-7 h-7 flex items-center justify-center text-white bg-[#533AFD] hover:bg-[#4529E8] rounded-full shadow-sm hover:shadow-md transition-all duration-200 transform hover:scale-105"
              title="Where to find your API keys"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="relative">
            <input
              type="text"
              value={publishableKey}
              onChange={(e) => setPublishableKey(e.target.value)}
              placeholder="pk_test_..."
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#533AFD] focus:border-[#533AFD] text-base bg-gray-50"
            />
            <button
              onClick={() => publishableKey.trim() && nextSlide()}
              disabled={!publishableKey.trim()}
              className={`absolute right-3 top-1/2 transform -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                publishableKey.trim() 
                  ? 'bg-[#533AFD] text-white hover:bg-[#4529E8] cursor-pointer' 
                  : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <AnimatePresence>
            {showApiKeyInfo && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 bg-blue-50 border border-blue-200 rounded-xl p-3"
              >
                <div className="text-xs text-blue-800">
                  <p className="font-medium mb-1">Find in Stripe Dashboard:</p>
                  <p>Developers → API keys → Copy Publishable key</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )
    },
    // Slide 2: Secret Key
    {
      title: "Secret Key",
      content: (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Secret Key</h2>
            <button
              onClick={() => setShowApiKeyInfo(!showApiKeyInfo)}
              className="w-7 h-7 flex items-center justify-center text-white bg-[#533AFD] hover:bg-[#4529E8] rounded-full shadow-sm hover:shadow-md transition-all duration-200 transform hover:scale-105"
              title="Where to find your API keys"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="relative">
            <input
              type={showSecretKey ? "text" : "password"}
              value={secretKey}
              onChange={(e) => setSecretKey(e.target.value)}
              placeholder="sk_test_..."
              className="w-full px-4 py-3 pr-20 border border-gray-300 rounded-xl focus:ring-2 focus:ring-[#533AFD] focus:border-[#533AFD] text-base bg-gray-50"
            />
            <button
              type="button"
              onClick={() => setShowSecretKey(!showSecretKey)}
              className="absolute right-12 top-1/2 transform -translate-y-1/2 w-6 h-6 bg-gray-200 rounded-md flex items-center justify-center text-gray-500 hover:text-gray-700"
            >
              {showSecretKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            </button>
            <button
              onClick={() => secretKey.trim() && saveApiKeys()}
              disabled={!secretKey.trim() || loading || validating}
              className={`absolute right-3 top-1/2 transform -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                secretKey.trim() && !loading && !validating
                  ? 'bg-[#533AFD] text-white hover:bg-[#4529E8] cursor-pointer' 
                  : 'bg-gray-200 text-gray-500 cursor-not-allowed'
              }`}
            >
              {loading || validating ? (
                <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <ChevronRight className="w-4 h-4" />
              )}
            </button>
          </div>
          <AnimatePresence>
            {showApiKeyInfo && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 bg-blue-50 border border-blue-200 rounded-xl p-3"
              >
                <div className="text-xs text-blue-800">
                  <p className="font-medium mb-1">Find in Stripe Dashboard:</p>
                  <p>Developers → API keys → Copy Secret key</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )
    }
  ];

  return (
    <div className="bg-white rounded-3xl border border-gray-200 p-6 w-96 h-64 flex flex-col justify-center mx-auto">
      <AnimatePresence mode="wait">
        <motion.div
          key={currentSlide}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="w-full"
        >
          {slides[currentSlide].content}
        </motion.div>
      </AnimatePresence>

      {/* Error/Success Messages */}
      {error && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-xl">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {success && (
        <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-xl">
          <p className="text-green-800 text-sm">{success}</p>
        </div>
      )}
    </div>
  );
};

export default StripeApiKeySetup;
