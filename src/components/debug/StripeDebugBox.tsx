import React, { useState, useEffect } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from '@heroicons/react/24/outline';

interface StripeDebugData {
  connectionStatus: {
    connected: boolean;
    stripe_user_id?: string;
    connected_at?: string;
    charges_enabled?: boolean;
    payouts_enabled?: boolean;
    details_submitted?: boolean;
    requirements?: any;
    error?: string;
  };
  accountDetails?: any;
  analytics?: {
    balance?: any;
    revenue?: any;
    customers?: any;
    subscriptions?: any;
    transactions?: any;
    invoices?: any;
    disputes?: any;
  };
  rawConnectionData?: any;
}

interface StripeDebugBoxProps {
  userId: string;
  isVisible: boolean;
}

export const StripeDebugBox: React.FC<StripeDebugBoxProps> = ({ userId, isVisible }) => {
  const [debugData, setDebugData] = useState<StripeDebugData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    server: true,
    connection: true,
    account: false,
    analytics: false,
    raw: false,
    troubleshooting: false,
  });

  const fetchDebugData = async () => {
    if (!userId) return;
    
    setLoading(true);
    setError(null);
    
    try {
      let statusData = null;
      let analyticsData = null;
      let rawData = null;

      // Fetch connection status with detailed error handling
      try {
        const statusResponse = await fetch(`http://localhost:3001/api/stripe/status/${userId}`);
        if (!statusResponse.ok) {
          throw new Error(`Status API returned ${statusResponse.status}: ${statusResponse.statusText}`);
        }
        const statusText = await statusResponse.text();
        try {
          statusData = JSON.parse(statusText);
        } catch (parseError) {
          console.error('Status API returned non-JSON:', statusText.substring(0, 200));
          throw new Error(`Status API returned HTML instead of JSON. Server response: ${statusText.substring(0, 100)}...`);
        }
      } catch (statusError: any) {
        console.error('Status API error:', statusError);
        statusData = { error: statusError.message, connected: false };
      }

      // Fetch analytics data with detailed error handling
      try {
        const analyticsResponse = await fetch(`http://localhost:3001/api/stripe/analytics/${userId}`);
        if (!analyticsResponse.ok) {
          throw new Error(`Analytics API returned ${analyticsResponse.status}: ${analyticsResponse.statusText}`);
        }
        const analyticsText = await analyticsResponse.text();
        try {
          analyticsData = JSON.parse(analyticsText);
        } catch (parseError) {
          console.error('Analytics API returned non-JSON:', analyticsText.substring(0, 200));
          throw new Error(`Analytics API returned HTML instead of JSON. Server response: ${analyticsText.substring(0, 100)}...`);
        }
      } catch (analyticsError: any) {
        console.error('Analytics API error:', analyticsError);
        analyticsData = { error: analyticsError.message };
      }

      // Fetch raw connection data with detailed error handling
      try {
        const rawResponse = await fetch(`http://localhost:3001/api/stripe/debug/${userId}`);
        if (!rawResponse.ok) {
          throw new Error(`Debug API returned ${rawResponse.status}: ${rawResponse.statusText}`);
        }
        const rawText = await rawResponse.text();
        try {
          rawData = JSON.parse(rawText);
        } catch (parseError) {
          console.error('Debug API returned non-JSON:', rawText.substring(0, 200));
          throw new Error(`Debug API returned HTML instead of JSON. Server response: ${rawText.substring(0, 100)}...`);
        }
      } catch (rawError: any) {
        console.error('Debug API error:', rawError);
        rawData = { error: rawError.message };
      }

      setDebugData({
        connectionStatus: statusData,
        analytics: analyticsData,
        rawConnectionData: rawData,
      });
      setLastRefresh(new Date());
    } catch (err: any) {
      console.error('Error fetching Stripe debug data:', err);
      setError(err.message || 'Failed to fetch debug data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isVisible && userId) {
      fetchDebugData();
    }
  }, [isVisible, userId]);

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const formatJSON = (data: any) => {
    return JSON.stringify(data, null, 2);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      // Show a temporary success message
      const button = document.activeElement as HTMLButtonElement;
      if (button) {
        const originalText = button.textContent;
        button.textContent = 'Copied!';
        button.className = button.className.replace('bg-gray-700 hover:bg-gray-600', 'bg-green-600');
        setTimeout(() => {
          button.textContent = originalText;
          button.className = button.className.replace('bg-green-600', 'bg-gray-700 hover:bg-gray-600');
        }, 1000);
      }
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
    }
  };

  const copyAllDebugData = async () => {
    if (!debugData) return;

    const timestamp = new Date().toISOString();
    const debugReport = `
=== STRIPE CONNECT DEBUG REPORT ===
Generated: ${timestamp}
User ID: ${userId}
Last Refresh: ${lastRefresh?.toISOString() || 'Never'}

=== SERVER STATUS ===
Status API: ${debugData.connectionStatus?.error ? 'FAILED' : 'OK'}
Analytics API: ${debugData.analytics?.error ? 'FAILED' : 'OK'}
Debug API: ${debugData.rawConnectionData?.error ? 'FAILED' : 'OK'}

${debugData.connectionStatus?.error ? `Status API Error: ${debugData.connectionStatus.error}` : ''}
${debugData.analytics?.error ? `Analytics API Error: ${debugData.analytics.error}` : ''}
${debugData.rawConnectionData?.error ? `Debug API Error: ${debugData.rawConnectionData.error}` : ''}

=== CONNECTION STATUS ===
Connected: ${debugData.connectionStatus?.connected || false}
Stripe User ID: ${debugData.connectionStatus?.stripe_user_id || 'N/A'}
Connected At: ${debugData.connectionStatus?.connected_at || 'N/A'}
Charges Enabled: ${debugData.connectionStatus?.charges_enabled || false}
Payouts Enabled: ${debugData.connectionStatus?.payouts_enabled || false}
Details Submitted: ${debugData.connectionStatus?.details_submitted || false}
Country: ${debugData.connectionStatus?.country || 'N/A'}
Default Currency: ${debugData.connectionStatus?.default_currency || 'N/A'}
Business Type: ${debugData.connectionStatus?.business_type || 'N/A'}

=== ANALYTICS DATA ===
${debugData.analytics?.error ? `ERROR: ${debugData.analytics.error}` : ''}
${debugData.analytics?.balance ? `
Balance:
  Available: $${debugData.analytics.balance.available?.toLocaleString() || 0}
  Pending: $${debugData.analytics.balance.pending?.toLocaleString() || 0}
  Currency: ${debugData.analytics.balance.currency || 'N/A'}
` : 'No balance data'}

${debugData.analytics?.customers ? `
Customers:
  Total: ${debugData.analytics.customers.total || 0}
  Active: ${debugData.analytics.customers.active || 0}
  New This Month: ${debugData.analytics.customers.new_this_month || 0}
  Lifetime Value: $${debugData.analytics.customers.lifetime_value?.toLocaleString() || 0}
` : 'No customer data'}

${debugData.analytics?.subscriptions ? `
Subscriptions:
  Total: ${debugData.analytics.subscriptions.total || 0}
  Active: ${debugData.analytics.subscriptions.active || 0}
  MRR: $${debugData.analytics.subscriptions.mrr?.toLocaleString() || 0}
  Churn Rate: ${debugData.analytics.subscriptions.churn_rate || 0}%
  Upgrade Rate: ${debugData.analytics.subscriptions.upgrade_rate || 0}%
` : 'No subscription data'}

${debugData.analytics?.revenue ? `
Revenue:
  Total: $${debugData.analytics.revenue.total?.toLocaleString() || 0}
  Monthly: $${debugData.analytics.revenue.monthly?.toLocaleString() || 0}
  Growth Rate: ${debugData.analytics.revenue.growth_rate || 0}%
  Average Transaction: $${debugData.analytics.revenue.average_transaction?.toLocaleString() || 0}
` : 'No revenue data'}

=== RAW CONNECTION DATA ===
${debugData.rawConnectionData?.error ? `ERROR: ${debugData.rawConnectionData.error}` : ''}
${debugData.rawConnectionData?.connected === false ? `NO CONNECTION DATA: ${debugData.rawConnectionData.message || 'Not found'}` : ''}
${debugData.rawConnectionData && !debugData.rawConnectionData.error && debugData.rawConnectionData.connected !== false ? 
  JSON.stringify(debugData.rawConnectionData, null, 2) : ''}

=== BROWSER INFO ===
User Agent: ${navigator.userAgent}
URL: ${window.location.href}
Timestamp: ${timestamp}

=== END DEBUG REPORT ===
    `.trim();

    await copyToClipboard(debugReport);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 right-4 w-96 max-h-96 bg-gray-900 text-white rounded-lg shadow-2xl border border-gray-700 z-50 overflow-hidden resize">
      <style jsx>{`
        .resize {
          resize: both;
          min-width: 320px;
          min-height: 200px;
          max-width: 80vw;
          max-height: 80vh;
        }
      `}</style>
      <div className="bg-gray-800 px-4 py-2 border-b border-gray-700">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-semibold text-green-400">🔧 Stripe Connect Debug</h3>
          <div className="flex gap-2">
            <button
              onClick={copyAllDebugData}
              disabled={loading || !debugData}
              className="text-xs bg-blue-700 hover:bg-blue-600 px-2 py-1 rounded text-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Copy all debug information to clipboard"
            >
              📋 Copy All
            </button>
            <button
              onClick={fetchDebugData}
              disabled={loading}
              className="text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded text-gray-300 disabled:opacity-50"
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>
        {lastRefresh && (
          <div className="text-xs text-gray-500">
            Last updated: {lastRefresh.toLocaleTimeString()}
          </div>
        )}
      </div>

      <div className="overflow-y-auto max-h-80 p-3 text-xs">
        {error && (
          <div className="bg-red-900/50 border border-red-700 rounded p-3 mb-3">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-red-300 font-semibold">🚨 Debug Error</h4>
              <div className="flex gap-2">
                <button
                  onClick={() => copyToClipboard(`STRIPE DEBUG ERROR:\nUser ID: ${userId}\nTimestamp: ${new Date().toISOString()}\nError: ${error}\nURL: ${window.location.href}\nUser Agent: ${navigator.userAgent}`)}
                  className="text-xs bg-red-700 hover:bg-red-600 px-2 py-1 rounded text-red-200"
                  title="Copy error with context for troubleshooting"
                >
                  📋 Copy Error Report
                </button>
                <button
                  onClick={() => copyToClipboard(error)}
                  className="text-xs bg-red-800 hover:bg-red-700 px-2 py-1 rounded text-red-200"
                >
                  Copy Error
                </button>
              </div>
            </div>
            <pre className="text-red-200 text-xs whitespace-pre-wrap break-words max-h-32 overflow-y-auto bg-red-950/50 p-2 rounded">
              {error}
            </pre>
            <div className="mt-2 text-xs text-red-400">
              💡 This usually means the server at localhost:3001 is not running or not responding correctly.
            </div>
          </div>
        )}

        {loading && (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-green-400 mx-auto"></div>
            <p className="text-gray-400 mt-2">Loading debug data...</p>
          </div>
        )}

        {debugData && (
          <div className="space-y-3">
            {/* Server Status Check */}
            <div className="border border-gray-700 rounded">
              <button
                onClick={() => toggleSection('server')}
                className="w-full flex items-center justify-between p-2 bg-gray-800 hover:bg-gray-750 rounded-t"
              >
                <span className="font-medium text-cyan-400">Server Status</span>
                {expandedSections.server ? (
                  <ChevronUpIcon className="h-4 w-4" />
                ) : (
                  <ChevronDownIcon className="h-4 w-4" />
                )}
              </button>
              {expandedSections.server && (
                <div className="p-2 bg-gray-850">
                  <div className="space-y-2">
                    <div className="text-xs">
                      <div className="text-gray-400 mb-1">API Endpoints Status:</div>
                      <div className="space-y-1 pl-2">
                        <div className="flex justify-between">
                          <span className="text-gray-400">Status API:</span>
                          <span className={debugData.connectionStatus?.error ? 'text-red-400' : 'text-green-400'}>
                            {debugData.connectionStatus?.error ? '❌ Failed' : '✅ OK'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Analytics API:</span>
                          <span className={debugData.analytics?.error ? 'text-red-400' : 'text-green-400'}>
                            {debugData.analytics?.error ? '❌ Failed' : '✅ OK'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-400">Debug API:</span>
                          <span className={debugData.rawConnectionData?.error ? 'text-red-400' : 'text-green-400'}>
                            {debugData.rawConnectionData?.error ? '❌ Failed' : '✅ OK'}
                          </span>
                        </div>
                      </div>
                    </div>
                    {(debugData.connectionStatus?.error || debugData.analytics?.error || debugData.rawConnectionData?.error) && (
                      <div className="bg-yellow-900/30 border border-yellow-700 rounded p-2 mt-2">
                        <div className="text-yellow-300 text-xs font-medium mb-1">⚠️ API Errors Detected:</div>
                        {debugData.connectionStatus?.error && (
                          <div className="text-xs text-yellow-200 mb-1">
                            <span className="font-medium">Status:</span> {debugData.connectionStatus.error}
                          </div>
                        )}
                        {debugData.analytics?.error && (
                          <div className="text-xs text-yellow-200 mb-1">
                            <span className="font-medium">Analytics:</span> {debugData.analytics.error}
                          </div>
                        )}
                        {debugData.rawConnectionData?.error && (
                          <div className="text-xs text-yellow-200">
                            <span className="font-medium">Debug:</span> {debugData.rawConnectionData.error}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Connection Status Section */}
            <div className="border border-gray-700 rounded">
              <button
                onClick={() => toggleSection('connection')}
                className="w-full flex items-center justify-between p-2 bg-gray-800 hover:bg-gray-750 rounded-t"
              >
                <span className="font-medium text-blue-400">Connection Status</span>
                {expandedSections.connection ? (
                  <ChevronUpIcon className="h-4 w-4" />
                ) : (
                  <ChevronDownIcon className="h-4 w-4" />
                )}
              </button>
              {expandedSections.connection && (
                <div className="p-2 bg-gray-850">
                  {debugData.connectionStatus?.error ? (
                    <div className="bg-red-900/30 border border-red-700 rounded p-2">
                      <div className="text-red-300 text-xs font-medium mb-1">❌ Connection Check Failed</div>
                      <div className="text-red-200 text-xs">{debugData.connectionStatus.error}</div>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Connected:</span>
                        <span className={debugData.connectionStatus?.connected ? 'text-green-400' : 'text-red-400'}>
                          {debugData.connectionStatus?.connected ? '✅ Yes' : '❌ No'}
                        </span>
                      </div>
                      {debugData.connectionStatus?.stripe_user_id && (
                        <div className="flex justify-between">
                          <span className="text-gray-400">Account ID:</span>
                          <span className="text-yellow-400 font-mono text-xs">
                            {debugData.connectionStatus.stripe_user_id}
                          </span>
                        </div>
                      )}
                      {debugData.connectionStatus?.connected_at && (
                        <div className="flex justify-between">
                          <span className="text-gray-400">Connected At:</span>
                          <span className="text-gray-300">
                            {new Date(debugData.connectionStatus.connected_at).toLocaleString()}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-gray-400">Charges Enabled:</span>
                        <span className={debugData.connectionStatus?.charges_enabled ? 'text-green-400' : 'text-red-400'}>
                          {debugData.connectionStatus?.charges_enabled ? '✅' : '❌'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Payouts Enabled:</span>
                        <span className={debugData.connectionStatus?.payouts_enabled ? 'text-green-400' : 'text-red-400'}>
                          {debugData.connectionStatus?.payouts_enabled ? '✅' : '❌'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Details Submitted:</span>
                        <span className={debugData.connectionStatus?.details_submitted ? 'text-green-400' : 'text-yellow-400'}>
                          {debugData.connectionStatus?.details_submitted ? '✅' : '⚠️'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Analytics Section */}
            {debugData.analytics && (
              <div className="border border-gray-700 rounded">
                <button
                  onClick={() => toggleSection('analytics')}
                  className="w-full flex items-center justify-between p-2 bg-gray-800 hover:bg-gray-750 rounded-t"
                >
                  <span className="font-medium text-purple-400">Analytics Data</span>
                  {expandedSections.analytics ? (
                    <ChevronUpIcon className="h-4 w-4" />
                  ) : (
                    <ChevronDownIcon className="h-4 w-4" />
                  )}
                </button>
                {expandedSections.analytics && (
                  <div className="p-2 bg-gray-850">
                    {debugData.analytics.error ? (
                      <div className="bg-red-900/30 border border-red-700 rounded p-2">
                        <div className="text-red-300 text-xs font-medium mb-1">❌ Analytics Fetch Failed</div>
                        <div className="text-red-200 text-xs">{debugData.analytics.error}</div>
                      </div>
                    ) : (
                      <>
                        {debugData.analytics.balance && (
                          <div className="mb-2">
                            <div className="text-gray-400 font-medium mb-1">Balance:</div>
                            <div className="pl-2 space-y-1">
                              <div className="flex justify-between">
                                <span className="text-gray-400">Available:</span>
                                <span className="text-green-400">${debugData.analytics.balance.available?.toLocaleString() || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Pending:</span>
                                <span className="text-yellow-400">${debugData.analytics.balance.pending?.toLocaleString() || 0}</span>
                              </div>
                            </div>
                          </div>
                        )}
                        
                        {debugData.analytics.customers && (
                          <div className="mb-2">
                            <div className="text-gray-400 font-medium mb-1">Customers:</div>
                            <div className="pl-2 space-y-1">
                              <div className="flex justify-between">
                                <span className="text-gray-400">Total:</span>
                                <span className="text-blue-400">{debugData.analytics.customers.total || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Active:</span>
                                <span className="text-green-400">{debugData.analytics.customers.active || 0}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {debugData.analytics.subscriptions && (
                          <div className="mb-2">
                            <div className="text-gray-400 font-medium mb-1">Subscriptions:</div>
                            <div className="pl-2 space-y-1">
                              <div className="flex justify-between">
                                <span className="text-gray-400">MRR:</span>
                                <span className="text-green-400">${debugData.analytics.subscriptions.mrr?.toLocaleString() || 0}</span>
                              </div>
                              <div className="flex justify-between">
                                <span className="text-gray-400">Active:</span>
                                <span className="text-blue-400">{debugData.analytics.subscriptions.active || 0}</span>
                              </div>
                            </div>
                          </div>
                        )}

                        {!debugData.analytics.balance && !debugData.analytics.customers && !debugData.analytics.subscriptions && (
                          <div className="text-gray-400 text-xs italic">No analytics data available</div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Raw Data Section */}
            {debugData.rawConnectionData && (
              <div className="border border-gray-700 rounded">
                <button
                  onClick={() => toggleSection('raw')}
                  className="w-full flex items-center justify-between p-2 bg-gray-800 hover:bg-gray-750 rounded-t"
                >
                  <span className="font-medium text-orange-400">Raw Connection Data</span>
                  {expandedSections.raw ? (
                    <ChevronUpIcon className="h-4 w-4" />
                  ) : (
                    <ChevronDownIcon className="h-4 w-4" />
                  )}
                </button>
                {expandedSections.raw && (
                  <div className="p-2 bg-gray-850">
                    {debugData.rawConnectionData.error ? (
                      <div className="bg-red-900/30 border border-red-700 rounded p-2">
                        <div className="text-red-300 text-xs font-medium mb-1">❌ Raw Data Fetch Failed</div>
                        <div className="text-red-200 text-xs">{debugData.rawConnectionData.error}</div>
                      </div>
                    ) : debugData.rawConnectionData.connected === false ? (
                      <div className="bg-yellow-900/30 border border-yellow-700 rounded p-2">
                        <div className="text-yellow-300 text-xs font-medium mb-1">⚠️ No Connection Data Found</div>
                        <div className="text-yellow-200 text-xs">
                          {debugData.rawConnectionData.message || 'No Stripe connection data exists in the database'}
                        </div>
                      </div>
                    ) : (
                      <div className="relative">
                        <button
                          onClick={() => copyToClipboard(formatJSON(debugData.rawConnectionData))}
                          className="absolute top-1 right-1 text-xs bg-gray-700 hover:bg-gray-600 px-2 py-1 rounded text-gray-300"
                        >
                          Copy
                        </button>
                        <pre className="text-xs text-gray-300 overflow-x-auto bg-gray-900 p-2 rounded border max-h-32 overflow-y-auto">
                          {formatJSON(debugData.rawConnectionData)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Troubleshooting Section */}
            <div className="border border-gray-700 rounded">
              <button
                onClick={() => toggleSection('troubleshooting')}
                className="w-full flex items-center justify-between p-2 bg-gray-800 hover:bg-gray-750 rounded-t"
              >
                <span className="font-medium text-indigo-400">🔧 Troubleshooting</span>
                {expandedSections.troubleshooting ? (
                  <ChevronUpIcon className="h-4 w-4" />
                ) : (
                  <ChevronDownIcon className="h-4 w-4" />
                )}
              </button>
              {expandedSections.troubleshooting && (
                <div className="p-2 bg-gray-850">
                  <div className="space-y-2 text-xs">
                    <div className="bg-blue-900/30 border border-blue-700 rounded p-2">
                      <div className="text-blue-300 font-medium mb-1">💡 Common Issues & Solutions:</div>
                      <div className="text-blue-200 space-y-1">
                        <div>• <strong>HTML instead of JSON:</strong> Server not running on port 3001</div>
                        <div>• <strong>No connection data:</strong> Stripe Connect not completed or server restarted</div>
                        <div>• <strong>CORS errors:</strong> Frontend and backend on different domains</div>
                        <div>• <strong>404 errors:</strong> API endpoints not loaded, restart server</div>
                      </div>
                    </div>
                    
                    <div className="bg-green-900/30 border border-green-700 rounded p-2">
                      <div className="text-green-300 font-medium mb-1">✅ Quick Checks:</div>
                      <div className="text-green-200 space-y-1">
                        <div>• Server running: <code className="bg-gray-800 px-1 rounded">curl localhost:3001/api/stripe/status/{userId}</code></div>
                        <div>• Browser console: Check for network errors</div>
                        <div>• User ID: Ensure you're authenticated with correct user</div>
                      </div>
                    </div>

                    <div className="bg-purple-900/30 border border-purple-700 rounded p-2">
                      <div className="text-purple-300 font-medium mb-1">🚀 Usage Tips:</div>
                      <div className="text-purple-200 space-y-1">
                        <div>• <kbd className="bg-gray-800 px-1 rounded text-xs">Ctrl+Shift+D</kbd> - Toggle debug box</div>
                        <div>• <strong>📋 Copy All</strong> - Copies complete debug report for sharing</div>
                        <div>• <strong>📋 Copy Error Report</strong> - Copies error with full context</div>
                        <div>• Click section headers to expand/collapse</div>
                        <div>• Drag corners to resize the debug box</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StripeDebugBox;
