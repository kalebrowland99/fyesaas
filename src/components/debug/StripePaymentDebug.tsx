import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';

interface DebugData {
  connection: any;
  account: any;
  balance: any;
  recent_charges: any[];
  totals: any;
}

export const StripePaymentDebug: React.FC = () => {
  const { currentUser } = useAuth();
  const [debugData, setDebugData] = useState<DebugData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  const fetchDebugData = async () => {
    if (!currentUser) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`http://localhost:3001/api/stripe/debug/${currentUser.uid}`);
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      setDebugData(data);
      console.log('🔍 Debug Data:', data);
      
    } catch (err: any) {
      console.error('Debug fetch error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  if (!currentUser) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!isVisible ? (
        <button
          onClick={() => setIsVisible(true)}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg shadow-lg font-medium"
        >
          🔍 Debug Payments
        </button>
      ) : (
        <div className="bg-white border border-gray-300 rounded-lg shadow-xl max-w-2xl max-h-96 overflow-auto">
          <div className="p-4 border-b border-gray-200 flex justify-between items-center">
            <h3 className="font-semibold text-gray-800">Stripe Payment Debug</h3>
            <div className="flex gap-2">
              <button
                onClick={fetchDebugData}
                disabled={loading}
                className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm disabled:opacity-50"
              >
                {loading ? '⏳' : '🔄'} Refresh
              </button>
              <button
                onClick={() => setIsVisible(false)}
                className="text-gray-500 hover:text-gray-700 text-xl leading-none"
              >
                ×
              </button>
            </div>
          </div>
          
          <div className="p-4 space-y-4 text-sm">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded p-3">
                <p className="text-red-800 font-medium">Error:</p>
                <p className="text-red-700">{error}</p>
              </div>
            )}
            
            {debugData && (
              <>
                {/* Account Info */}
                <div className="bg-gray-50 rounded p-3">
                  <h4 className="font-medium text-gray-800 mb-2">Account Info</h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>ID: {debugData.account.id}</div>
                    <div>Country: {debugData.account.country}</div>
                    <div>Currency: {debugData.account.default_currency}</div>
                    <div>Type: {debugData.account.type}</div>
                    <div>Charges: {debugData.account.charges_enabled ? '✅' : '❌'}</div>
                    <div>Payouts: {debugData.account.payouts_enabled ? '✅' : '❌'}</div>
                  </div>
                </div>

                {/* Revenue Summary */}
                <div className="bg-green-50 border border-green-200 rounded p-3">
                  <h4 className="font-medium text-green-800 mb-2">Revenue Summary</h4>
                  <div className="text-xs space-y-1">
                    <div>Total Charges: {debugData.totals.total_charges}</div>
                    <div>Paid Charges: {debugData.totals.paid_charges}</div>
                    <div className="font-bold text-lg">
                      Revenue: ${debugData.totals.total_revenue_dollars}
                    </div>
                  </div>
                </div>

                {/* Balance */}
                <div className="bg-blue-50 rounded p-3">
                  <h4 className="font-medium text-blue-800 mb-2">Balance</h4>
                  <div className="text-xs space-y-1">
                    {debugData.balance.available.map((bal: any, i: number) => (
                      <div key={i}>Available: {bal.amount / 100} {bal.currency}</div>
                    ))}
                    {debugData.balance.pending.map((bal: any, i: number) => (
                      <div key={i}>Pending: {bal.amount / 100} {bal.currency}</div>
                    ))}
                  </div>
                </div>

                {/* Recent Charges */}
                <div className="bg-yellow-50 rounded p-3">
                  <h4 className="font-medium text-yellow-800 mb-2">Recent Charges</h4>
                  {debugData.recent_charges.length === 0 ? (
                    <p className="text-yellow-700 text-xs">No charges found</p>
                  ) : (
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {debugData.recent_charges.map((charge, i) => (
                        <div key={i} className="text-xs border-b border-yellow-200 pb-1">
                          <div className="flex justify-between">
                            <span>${charge.amount / 100}</span>
                            <span className={charge.paid ? 'text-green-600' : 'text-red-600'}>
                              {charge.status}
                            </span>
                          </div>
                          <div className="text-gray-600">
                            {charge.created} • {charge.livemode ? 'LIVE' : 'TEST'}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Copy Button */}
                <button
                  onClick={() => copyToClipboard(JSON.stringify(debugData, null, 2))}
                  className="w-full bg-gray-600 hover:bg-gray-700 text-white py-2 rounded text-sm"
                >
                  📋 Copy Full Debug Data
                </button>
              </>
            )}
            
            {!debugData && !loading && (
              <p className="text-gray-600 text-center py-4">
                Click "Refresh" to fetch debug data
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default StripePaymentDebug;
