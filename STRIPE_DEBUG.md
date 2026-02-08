# Stripe Connect Debug Box

A comprehensive debugging tool for Stripe Connect integration that displays all connection data and analytics when Stripe Connect is active.

## Features

- **Real-time Connection Status**: Shows current Stripe Connect status, account details, and capabilities
- **Server Status Monitoring**: Displays API endpoint health and connection diagnostics
- **Analytics Overview**: Displays balance, customer metrics, subscription data, and transaction summaries
- **Raw Data Viewer**: Shows complete connection data with JSON formatting and copy functionality
- **Copy All Feature**: One-click copy of complete debug report for easy sharing and troubleshooting
- **Error Handling**: Detailed error messages with troubleshooting guidance
- **Keyboard Shortcut**: Toggle with `Ctrl+Shift+D` when Stripe is connected
- **Auto-refresh**: Manual refresh button with timestamp tracking
- **Collapsible Sections**: Organized data display with expandable sections
- **Resizable Interface**: Drag corners to resize the debug box
- **Troubleshooting Guide**: Built-in help section with common solutions

## Usage

### Accessing the Debug Box

1. **Automatic Appearance**: The debug toggle button appears automatically when Stripe Connect is successfully connected
2. **Manual Toggle**: Click the green "🔧 Debug" button in the bottom-left corner
3. **Keyboard Shortcut**: Press `Ctrl+Shift+D` to quickly toggle the debug box

### Copying Debug Information

1. **Copy All**: Click the "📋 Copy All" button in the header to copy a complete debug report
2. **Copy Error Report**: When errors occur, use "📋 Copy Error Report" for detailed error context
3. **Individual Copy**: Each section has its own copy button for specific data
4. **Formatted Output**: All copied data is formatted for easy reading and sharing

### Sample Debug Report Output

When you click "📋 Copy All", you'll get a comprehensive report like this:

```
=== STRIPE CONNECT DEBUG REPORT ===
Generated: 2025-11-25T23:15:30.123Z
User ID: MK0GbLxdIVNiCKK5jCxlLFW43Dp1
Last Refresh: 2025-11-25T23:15:25.456Z

=== SERVER STATUS ===
Status API: OK
Analytics API: OK
Debug API: FAILED

Debug API Error: Debug API returned HTML instead of JSON. Server response: <!DOCTYPE html>...

=== CONNECTION STATUS ===
Connected: true
Stripe User ID: acct_1SPohlEOeZ2FDfxX
Connected At: 2025-11-25T22:42:49.278Z
Charges Enabled: true
Payouts Enabled: false
Details Submitted: false
Country: US
Default Currency: usd
Business Type: individual

=== ANALYTICS DATA ===
Balance:
  Available: $1,250
  Pending: $340
  Currency: usd

Customers:
  Total: 15
  Active: 12
  New This Month: 3
  Lifetime Value: $2,500

=== RAW CONNECTION DATA ===
ERROR: No connection data found

=== BROWSER INFO ===
User Agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)...
URL: http://localhost:3002/dashboard
Timestamp: 2025-11-25T23:15:30.123Z
```

This format makes it easy to paste into support requests, GitHub issues, or share with developers for troubleshooting.

### Available on Pages

The debug box is available on:
- Main Dashboard (`/dashboard`)
- AI Chat Interface (`/chat`)

### Debug Sections

#### Server Status
- API endpoint health monitoring
- Individual endpoint status (Status/Analytics/Debug APIs)
- Error detection and reporting
- Connection diagnostics

#### Connection Status
- Connection state (connected/disconnected)
- Stripe Account ID
- Connection timestamp
- Charges enabled status
- Payouts enabled status
- Details submission status
- Error handling for connection failures

#### Analytics Data
- Account balance (available/pending)
- Customer metrics (total/active)
- Subscription data (MRR/active subscriptions)
- Transaction summaries
- Graceful handling of missing data

#### Raw Connection Data
- Complete database record (with sensitive tokens hidden)
- Full Stripe account details from API
- JSON formatted with copy functionality
- Clear messaging for missing connection data

#### Troubleshooting Guide
- Common issues and solutions
- Quick diagnostic commands
- Keyboard shortcuts reference
- Step-by-step debugging help

## API Endpoints

The debug box uses these endpoints:

- `GET /api/stripe/status/:userId` - Enhanced connection status with detailed account info
- `GET /api/stripe/analytics/:userId` - Analytics and metrics data
- `GET /api/stripe/debug/:userId` - Complete debug data with raw connection info

## Development

### Adding Debug to New Components

```tsx
import StripeDebugBox from '../debug/StripeDebugBox';

// Add state
const [stripeConnected, setStripeConnected] = useState(false);
const [showStripeDebug, setShowStripeDebug] = useState(false);

// Add keyboard shortcut
useEffect(() => {
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey && event.shiftKey && event.key === 'D' && stripeConnected) {
      event.preventDefault();
      setShowStripeDebug(prev => !prev);
    }
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, [stripeConnected]);

// Add to render
{stripeConnected && (
  <>
    <button onClick={() => setShowStripeDebug(!showStripeDebug)}>
      {showStripeDebug ? '🔧 Hide Debug' : '🔧 Debug'}
    </button>
    <StripeDebugBox userId={userId} isVisible={showStripeDebug} />
  </>
)}
```

## Security Notes

- Sensitive tokens (access_token, refresh_token) are hidden in debug output
- Debug box only appears when user is authenticated and Stripe is connected
- All data is fetched client-side from authenticated endpoints

## Troubleshooting

### Debug Box Not Appearing
1. Ensure Stripe Connect is properly connected
2. Check browser console for connection errors
3. Verify user authentication status

### Data Not Loading
1. Check network tab for API call failures
2. Verify server endpoints are running
3. Check Firebase/database connectivity

### Keyboard Shortcut Not Working
1. Ensure Stripe is connected (shortcut only works when connected)
2. Check for conflicting browser shortcuts
3. Try clicking the manual toggle button instead
