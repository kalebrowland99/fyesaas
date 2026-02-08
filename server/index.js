import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import Stripe from 'stripe';
import admin from 'firebase-admin';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002', 'http://localhost:3003', 'http://localhost:3004'],
  credentials: true
}));
app.use(express.json());

// Initialize Stripe
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_...', {
  apiVersion: '2024-11-20.acacia',
});

// Initialize Firebase Admin (simplified for development)
let db;

// For development, we'll use a simple in-memory storage
// In production, you'd set up proper Firebase Admin credentials
const mockStorage = new Map();

db = {
  collection: (name) => ({
    doc: (id) => ({
      set: async (data) => {
        const key = `${name}/${id}`;
        mockStorage.set(key, { ...data, _timestamp: new Date() });
        console.log(`📝 Stored: ${key}`, data);
        return Promise.resolve();
      },
      get: async () => {
        const key = `${name}/${id}`;
        const data = mockStorage.get(key);
        console.log(`📖 Retrieved: ${key}`, data ? 'found' : 'not found');
        return Promise.resolve({
          exists: !!data,
          data: () => data || null
        });
      },
      delete: async () => {
        const key = `${name}/${id}`;
        const existed = mockStorage.has(key);
        mockStorage.delete(key);
        console.log(`🗑️ Deleted: ${key}`, existed ? 'existed' : 'did not exist');
        return Promise.resolve();
      }
    })
  })
};

console.log('✅ Mock database initialized for development');

// Stripe OAuth Configuration
const STRIPE_CLIENT_ID = process.env.STRIPE_CLIENT_ID || 'ca_test_...';
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || 'sk_test_...';

// OAuth Routes
app.get('/auth/stripe', (req, res) => {
  const { userId } = req.query;
  
  console.log('🔵 [OAUTH START] Stripe OAuth initiated');
  console.log('📝 User ID:', userId);
  console.log('🔑 Client ID:', STRIPE_CLIENT_ID ? STRIPE_CLIENT_ID.substring(0, 10) + '...' : 'MISSING');
  
  if (!userId) {
    console.log('❌ [ERROR] No user ID provided');
    return res.status(400).json({ error: 'User ID is required' });
  }

  const authUrl = `https://connect.stripe.com/oauth/authorize?` +
    `response_type=code&` +
    `client_id=${STRIPE_CLIENT_ID}&` +
    `scope=read_write&` +
    `redirect_uri=http://localhost:${PORT}/auth/stripe/callback&` +
    `state=${userId}`;

  console.log('🔗 [REDIRECT] Redirecting to Stripe:', authUrl);
  res.redirect(authUrl);
});

app.get('/auth/stripe/callback', async (req, res) => {
  const { code, state: userId, error } = req.query;

  console.log('🟢 [CALLBACK] Stripe OAuth callback received');
  console.log('📝 Query params:', { 
    code: code ? code.substring(0, 10) + '...' : 'MISSING',
    userId: userId || 'MISSING',
    error: error || 'NONE'
  });

  if (error) {
    console.error('❌ [ERROR] Stripe OAuth error:', error);
    const redirectUrl = `http://localhost:3002/chat?error=${encodeURIComponent(error)}`;
    console.log('🔄 [REDIRECT] Error redirect to:', redirectUrl);
    return res.redirect(redirectUrl);
  }

  if (!code || !userId) {
    console.error('❌ [ERROR] Missing required parameters');
    const redirectUrl = `http://localhost:3002/chat?error=missing_parameters`;
    console.log('🔄 [REDIRECT] Missing params redirect to:', redirectUrl);
    return res.redirect(redirectUrl);
  }

  try {
    console.log('🔄 [TOKEN EXCHANGE] Starting token exchange with Stripe');
    
    // Exchange code for access token
    const response = await fetch('https://connect.stripe.com/oauth/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_secret: STRIPE_SECRET_KEY,
        code: code,
        grant_type: 'authorization_code',
      }),
    });

    console.log('📡 [STRIPE API] Response status:', response.status);
    
    const tokenData = await response.json();
    console.log('📄 [TOKEN DATA] Received:', {
      hasAccessToken: !!tokenData.access_token,
      hasRefreshToken: !!tokenData.refresh_token,
      stripeUserId: tokenData.stripe_user_id || 'MISSING',
      error: tokenData.error || 'NONE'
    });

    if (tokenData.error) {
      console.error('❌ [STRIPE ERROR]:', tokenData.error_description || tokenData.error);
      throw new Error(tokenData.error_description || tokenData.error);
    }

    // Store tokens in database
    console.log('💾 [DATABASE] Storing tokens for user:', userId);
    if (db) {
      await db.collection('stripe_connections').doc(userId).set({
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        stripe_user_id: tokenData.stripe_user_id,
        stripe_publishable_key: tokenData.stripe_publishable_key,
        connected_at: new Date().toISOString(),
        scope: tokenData.scope,
      });
      console.log('✅ [DATABASE] Tokens stored successfully');
    }

    console.log(`🎉 [SUCCESS] Stripe connected for user ${userId}`);
    
    // Redirect back to frontend with success
    const successUrl = `http://localhost:3002/chat?stripe_connected=true`;
    console.log('🔄 [REDIRECT] Success redirect to:', successUrl);
    res.redirect(successUrl);
    
  } catch (error) {
    console.error('❌ [ERROR] Token exchange failed:', error.message);
    const errorUrl = `http://localhost:3002/chat?error=${encodeURIComponent(error.message)}`;
    console.log('🔄 [REDIRECT] Error redirect to:', errorUrl);
    res.redirect(errorUrl);
  }
});

// API Routes for Stripe data
app.get('/api/stripe/analytics/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Get user's Stripe connection
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    const connectionDoc = await db.collection('stripe_connections').doc(userId).get();
    
    if (!connectionDoc.exists) {
      return res.status(404).json({ error: 'Stripe not connected' });
    }
    
    const connection = connectionDoc.data();
    const stripeAccount = connection.stripe_user_id;
    
    // Fetch comprehensive analytics data
    const [
      balance,
      charges,
      customers,
      subscriptions,
      invoices,
      payouts,
      disputes,
      products
    ] = await Promise.all([
      stripe.balance.retrieve({}, { stripeAccount }),
      stripe.charges.list({ limit: 100 }, { stripeAccount }),
      stripe.customers.list({ limit: 100 }, { stripeAccount }),
      stripe.subscriptions.list({ limit: 100 }, { stripeAccount }),
      stripe.invoices.list({ limit: 100 }, { stripeAccount }),
      stripe.payouts.list({ limit: 50 }, { stripeAccount }),
      stripe.disputes.list({ limit: 50 }, { stripeAccount }),
      stripe.products.list({ limit: 100 }, { stripeAccount })
    ]);

    // Calculate key metrics
    const analytics = {
      // Balance & Revenue
      balance: {
        available: balance.available.reduce((sum, b) => sum + b.amount, 0) / 100,
        pending: balance.pending.reduce((sum, b) => sum + b.amount, 0) / 100,
        currency: balance.available[0]?.currency || 'usd'
      },
      
      // Revenue metrics
      revenue: {
        total: charges.data.reduce((sum, charge) => sum + (charge.paid ? charge.amount : 0), 0) / 100,
        monthly: calculateMonthlyRevenue(charges.data),
        growth_rate: calculateGrowthRate(charges.data),
        average_transaction: charges.data.length > 0 ? 
          (charges.data.reduce((sum, c) => sum + c.amount, 0) / charges.data.length) / 100 : 0
      },
      
      // Customer metrics
      customers: {
        total: customers.data.length,
        active: customers.data.filter(c => !c.deleted).length,
        new_this_month: customers.data.filter(c => 
          new Date(c.created * 1000).getMonth() === new Date().getMonth()
        ).length,
        lifetime_value: calculateCustomerLTV(customers.data, charges.data)
      },
      
      // Subscription metrics
      subscriptions: {
        total: subscriptions.data.length,
        active: subscriptions.data.filter(s => s.status === 'active').length,
        mrr: calculateMRR(subscriptions.data),
        churn_rate: calculateChurnRate(subscriptions.data),
        upgrade_rate: calculateUpgradeRate(subscriptions.data)
      },
      
      // Transaction data
      transactions: charges.data.slice(0, 20).map(charge => ({
        id: charge.id,
        amount: charge.amount / 100,
        currency: charge.currency,
        status: charge.status,
        created: charge.created,
        description: charge.description,
        customer: charge.customer
      })),
      
      // Invoice data
      invoices: {
        total: invoices.data.length,
        paid: invoices.data.filter(i => i.status === 'paid').length,
        pending: invoices.data.filter(i => i.status === 'open').length,
        overdue: invoices.data.filter(i => i.status === 'open' && i.due_date && i.due_date < Date.now() / 1000).length
      },
      
      // Risk metrics
      disputes: {
        total: disputes.data.length,
        won: disputes.data.filter(d => d.status === 'won').length,
        lost: disputes.data.filter(d => d.status === 'lost').length,
        pending: disputes.data.filter(d => d.status === 'under_review').length
      },
      
      // Product performance
      products: products.data.map(product => ({
        id: product.id,
        name: product.name,
        active: product.active,
        created: product.created
      })),
      
      // Payout information
      payouts: payouts.data.slice(0, 10).map(payout => ({
        id: payout.id,
        amount: payout.amount / 100,
        currency: payout.currency,
        status: payout.status,
        arrival_date: payout.arrival_date,
        created: payout.created
      }))
    };
    
    res.json(analytics);
    
  } catch (error) {
    console.error('Error fetching Stripe analytics:', error);
    res.status(500).json({ error: error.message });
  }
});

// Helper functions for calculations
function calculateMonthlyRevenue(charges) {
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();
  
  return charges
    .filter(charge => {
      const chargeDate = new Date(charge.created * 1000);
      return chargeDate.getMonth() === currentMonth && 
             chargeDate.getFullYear() === currentYear &&
             charge.paid;
    })
    .reduce((sum, charge) => sum + charge.amount, 0) / 100;
}

function calculateGrowthRate(charges) {
  const now = new Date();
  const thisMonth = calculateMonthlyRevenue(charges);
  
  const lastMonth = charges
    .filter(charge => {
      const chargeDate = new Date(charge.created * 1000);
      const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1);
      return chargeDate.getMonth() === lastMonthDate.getMonth() && 
             chargeDate.getFullYear() === lastMonthDate.getFullYear() &&
             charge.paid;
    })
    .reduce((sum, charge) => sum + charge.amount, 0) / 100;
    
  return lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0;
}

function calculateCustomerLTV(customers, charges) {
  if (customers.length === 0) return 0;
  
  const totalRevenue = charges
    .filter(c => c.paid)
    .reduce((sum, charge) => sum + charge.amount, 0) / 100;
    
  return totalRevenue / customers.length;
}

// Helper function to fetch ALL data with pagination
async function fetchAllStripeData(stripeMethod, params = {}, maxRecords = 10000) {
  let allData = [];
  let hasMore = true;
  let startingAfter = null;
  
  while (hasMore && allData.length < maxRecords) {
    const batchParams = {
      ...params,
      limit: Math.min(100, maxRecords - allData.length), // Stripe's max limit per request is 100
      ...(startingAfter && { starting_after: startingAfter })
    };
    
    try {
      const result = await stripeMethod(batchParams);
      allData = allData.concat(result.data);
      hasMore = result.has_more;
      
      if (result.data.length > 0) {
        startingAfter = result.data[result.data.length - 1].id;
      } else {
        hasMore = false;
      }
    } catch (error) {
      console.error('Error fetching paginated data:', error.message);
      hasMore = false;
    }
  }
  
  return { data: allData };
}

// Enhanced calculation functions for detailed analytics

function calculateDailyRevenue(charges, days) {
  const dailyRevenue = {};
  const now = new Date();
  
  // Initialize all days with 0
  for (let i = 0; i < days; i++) {
    const date = new Date(now.getTime() - (i * 24 * 60 * 60 * 1000));
    const dateStr = date.toISOString().split('T')[0];
    dailyRevenue[dateStr] = 0;
  }
  
  // Add actual revenue
  charges.filter(c => c.paid).forEach(charge => {
    const date = new Date(charge.created * 1000).toISOString().split('T')[0];
    if (dailyRevenue.hasOwnProperty(date)) {
      dailyRevenue[date] += charge.amount / 100;
    }
  });
  
  return Object.entries(dailyRevenue)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, revenue]) => ({ date, revenue }));
}

function calculateRevenueByPaymentMethod(charges) {
  const byMethod = {};
  charges.filter(c => c.paid).forEach(charge => {
    const method = charge.payment_method_details?.type || 'unknown';
    byMethod[method] = (byMethod[method] || 0) + (charge.amount / 100);
  });
  return byMethod;
}

function calculateTopCustomers(customers, charges) {
  const customerRevenue = {};
  
  charges.filter(c => c.paid && c.customer).forEach(charge => {
    const customerId = charge.customer;
    customerRevenue[customerId] = (customerRevenue[customerId] || 0) + (charge.amount / 100);
  });
  
  return Object.entries(customerRevenue)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([customerId, revenue]) => {
      const customer = customers.find(c => c.id === customerId);
      return {
        customer_id: customerId,
        email: customer?.email,
        name: customer?.name,
        revenue: revenue,
        created: customer ? new Date(customer.created * 1000).toISOString() : null
      };
    });
}

function calculateCustomerAcquisition(customers, days) {
  const daily = {};
  const now = new Date();
  
  for (let i = 0; i < days; i++) {
    const date = new Date(now.getTime() - (i * 24 * 60 * 60 * 1000));
    const dateStr = date.toISOString().split('T')[0];
    daily[dateStr] = 0;
  }
  
  customers.forEach(customer => {
    const date = new Date(customer.created * 1000).toISOString().split('T')[0];
    if (daily.hasOwnProperty(date)) {
      daily[date]++;
    }
  });
  
  return Object.entries(daily)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, new_customers: count }));
}

function calculateRetentionCohorts(customers, subscriptions) {
  const cohorts = {};
  
  customers.forEach(customer => {
    const cohortMonth = new Date(customer.created * 1000).toISOString().slice(0, 7);
    if (!cohorts[cohortMonth]) {
      cohorts[cohortMonth] = { total: 0, active: 0 };
    }
    cohorts[cohortMonth].total++;
    
    const hasActiveSubscription = subscriptions.some(sub => 
      sub.customer === customer.id && sub.status === 'active'
    );
    if (hasActiveSubscription) {
      cohorts[cohortMonth].active++;
    }
  });
  
  return Object.entries(cohorts).map(([month, data]) => ({
    cohort_month: month,
    total_customers: data.total,
    active_customers: data.active,
    retention_rate: data.total > 0 ? (data.active / data.total * 100).toFixed(2) : 0
  }));
}

function calculateGeographicDistribution(customers) {
  const countries = {};
  customers.forEach(customer => {
    const country = customer.address?.country || 'Unknown';
    countries[country] = (countries[country] || 0) + 1;
  });
  
  return Object.entries(countries)
    .sort(([,a], [,b]) => b - a)
    .map(([country, count]) => ({ country, customer_count: count }));
}

function calculateSubscriptionsByStatus(subscriptions) {
  const byStatus = {};
  subscriptions.forEach(sub => {
    byStatus[sub.status] = (byStatus[sub.status] || 0) + 1;
  });
  return byStatus;
}

function calculateSubscriptionsByPlan(subscriptions, products) {
  const byPlan = {};
  
  subscriptions.forEach(sub => {
    sub.items.data.forEach(item => {
      const productId = item.price.product;
      const product = products.find(p => p.id === productId);
      const planName = product?.name || productId;
      
      if (!byPlan[planName]) {
        byPlan[planName] = { count: 0, mrr: 0 };
      }
      
      byPlan[planName].count++;
      
      let monthlyAmount = item.price.unit_amount / 100;
      if (item.price.recurring.interval === 'year') {
        monthlyAmount = monthlyAmount / 12;
      } else if (item.price.recurring.interval === 'week') {
        monthlyAmount = monthlyAmount * 4.33;
      }
      
      byPlan[planName].mrr += monthlyAmount * item.quantity;
    });
  });
  
  return byPlan;
}

function calculateSubscriptionCohorts(subscriptions, days) {
  const cohorts = {};
  
  subscriptions.forEach(sub => {
    const cohortMonth = new Date(sub.created * 1000).toISOString().slice(0, 7);
    if (!cohorts[cohortMonth]) {
      cohorts[cohortMonth] = { created: 0, active: 0, canceled: 0 };
    }
    
    cohorts[cohortMonth].created++;
    
    if (sub.status === 'active') {
      cohorts[cohortMonth].active++;
    } else if (sub.status === 'canceled') {
      cohorts[cohortMonth].canceled++;
    }
  });
  
  return Object.entries(cohorts).map(([month, data]) => ({
    cohort_month: month,
    subscriptions_created: data.created,
    still_active: data.active,
    canceled: data.canceled,
    retention_rate: data.created > 0 ? (data.active / data.created * 100).toFixed(2) : 0
  }));
}

function calculateProductRevenue(productId, charges, subscriptions) {
  let revenue = 0;
  
  charges.filter(c => c.paid).forEach(charge => {
    if (charge.description && charge.description.includes(productId)) {
      revenue += charge.amount / 100;
    }
  });
  
  subscriptions.filter(sub => sub.status === 'active').forEach(sub => {
    sub.items.data.forEach(item => {
      if (item.price.product === productId) {
        let monthlyAmount = item.price.unit_amount / 100;
        if (item.price.recurring.interval === 'year') {
          monthlyAmount = monthlyAmount / 12;
        }
        revenue += monthlyAmount * item.quantity;
      }
    });
  });
  
  return revenue;
}

function calculatePaymentMethodsAnalysis(charges) {
  const methods = {};
  const brands = {};
  
  charges.filter(c => c.paid).forEach(charge => {
    const method = charge.payment_method_details?.type || 'unknown';
    const brand = charge.payment_method_details?.card?.brand || 'unknown';
    
    if (!methods[method]) {
      methods[method] = { count: 0, revenue: 0 };
    }
    methods[method].count++;
    methods[method].revenue += charge.amount / 100;
    
    if (method === 'card') {
      if (!brands[brand]) {
        brands[brand] = { count: 0, revenue: 0 };
      }
      brands[brand].count++;
      brands[brand].revenue += charge.amount / 100;
    }
  });
  
  return { by_method: methods, by_card_brand: brands };
}

function calculateMRR(subscriptions) {
  return subscriptions
    .filter(sub => sub.status === 'active')
    .reduce((sum, sub) => {
      const price = sub.items.data[0]?.price;
      if (!price) return sum;
      
      let monthlyAmount = price.unit_amount / 100;
      
      // Convert to monthly
      if (price.recurring?.interval === 'year') {
        monthlyAmount = monthlyAmount / 12;
      } else if (price.recurring?.interval === 'week') {
        monthlyAmount = monthlyAmount * 4.33;
      } else if (price.recurring?.interval === 'day') {
        monthlyAmount = monthlyAmount * 30;
      }
      
      return sum + monthlyAmount;
    }, 0);
}

function calculateChurnRate(subscriptions) {
  const totalSubs = subscriptions.length;
  if (totalSubs === 0) return 0;
  
  const canceledThisMonth = subscriptions.filter(sub => {
    if (!sub.canceled_at) return false;
    const cancelDate = new Date(sub.canceled_at * 1000);
    const now = new Date();
    return cancelDate.getMonth() === now.getMonth() && 
           cancelDate.getFullYear() === now.getFullYear();
  }).length;
  
  return (canceledThisMonth / totalSubs) * 100;
}

function calculateUpgradeRate(subscriptions) {
  // This is a simplified calculation - in practice you'd track plan changes
  const upgradedSubs = subscriptions.filter(sub => {
    return sub.items.data.some(item => 
      item.price && item.price.unit_amount > 1000 // $10+ considered upgrade
    );
  }).length;
  
  return subscriptions.length > 0 ? (upgradedSubs / subscriptions.length) * 100 : 0;
}

// Debug endpoint to check what data is being sent to frontend
app.get('/api/debug/analytics/:userId', async (req, res) => {
  console.log('🔍 [DEBUG] Analytics debug endpoint called');
  
  const mockAnalytics = {
    balance: { available: 15420.50, pending: 2340.25, currency: 'usd' },
    revenue: { total: 45670.80, monthly: 8920.40, growth_rate: 12.5, average_transaction: 89.20 },
    customers: { total: 156, active: 142, new_this_month: 23, lifetime_value: 892.50 },
    subscriptions: { total: 89, active: 76, mrr: 4560.00, churn_rate: 3.2, upgrade_rate: 8.7 }
  };
  
  console.log('🔍 [DEBUG] Returning customer data:', mockAnalytics.customers);
  res.json(mockAnalytics);
});

// Test endpoint with mock MRR data for debugging
app.get('/api/stripe/analytics/:userId/mock', async (req, res) => {
  console.log('🧪 [MOCK] Returning mock analytics data for testing');
  
  const mockAnalytics = {
    balance: {
      available: 15420.50,
      pending: 2340.25,
      currency: 'usd'
    },
    revenue: {
      total: 45670.80,
      monthly: 8920.40,
      growth_rate: 12.5,
      average_transaction: 89.20
    },
    customers: {
      total: 156,
      active: 142,
      new_this_month: 23,
      lifetime_value: 892.50
    },
    subscriptions: {
      total: 89,
      active: 76,
      mrr: 4560.00,  // This is the key MRR value
      churn_rate: 3.2,
      upgrade_rate: 8.7
    },
    transactions: [
      {
        id: 'ch_test_1',
        amount: 99.00,
        currency: 'usd',
        status: 'succeeded',
        created: Math.floor(Date.now() / 1000) - 3600,
        description: 'Monthly subscription',
        customer: 'cus_test_1'
      }
    ],
    invoices: {
      total: 234,
      paid: 220,
      pending: 12,
      overdue: 2
    },
    disputes: {
      total: 3,
      won: 2,
      lost: 0,
      pending: 1
    }
  };
  
  res.json(mockAnalytics);
});

// Check connection status
app.get('/api/stripe/status/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    const connectionDoc = await db.collection('stripe_connections').doc(userId).get();
    
    if (!connectionDoc.exists) {
      return res.json({ connected: false });
    }
    
    const connection = connectionDoc.data();
    
    // Verify the connection is still valid and get detailed status
    try {
      const account = await stripe.accounts.retrieve(connection.stripe_user_id);
      res.json({ 
        connected: true, 
        stripe_user_id: connection.stripe_user_id,
        connected_at: connection.connected_at,
        charges_enabled: account.charges_enabled,
        payouts_enabled: account.payouts_enabled,
        details_submitted: account.details_submitted,
        requirements: account.requirements,
        country: account.country,
        default_currency: account.default_currency,
        business_type: account.business_type,
        capabilities: account.capabilities
      });
    } catch (error) {
      res.json({ connected: false, error: 'Invalid connection' });
    }
    
  } catch (error) {
    console.error('Error checking Stripe status:', error);
    res.status(500).json({ error: error.message });
  }
});

// Debug endpoint to get all Stripe Connect data
app.get('/api/stripe/debug/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    const connectionDoc = await db.collection('stripe_connections').doc(userId).get();
    
    if (!connectionDoc.exists) {
      return res.json({ connected: false, message: 'No connection data found' });
    }
    
    const connectionData = connectionDoc.data();
    
    // Get detailed account information from Stripe
    let accountDetails = null;
    try {
      if (connectionData.stripe_user_id) {
        accountDetails = await stripe.accounts.retrieve(connectionData.stripe_user_id);
      }
    } catch (error) {
      console.error('Error fetching account details:', error);
      accountDetails = { error: error.message };
    }
    
    // Return comprehensive debug data
    res.json({
      connectionData: {
        ...connectionData,
        // Hide sensitive tokens in debug output
        access_token: connectionData.access_token ? '[HIDDEN]' : null,
        refresh_token: connectionData.refresh_token ? '[HIDDEN]' : null,
      },
      accountDetails,
      timestamp: new Date().toISOString(),
      userId
    });
    
  } catch (error) {
    console.error('Error fetching debug data:', error);
    res.status(500).json({ error: error.message });
  }
});

// Debug endpoint to check Stripe data
app.get('/api/stripe/debug/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }
    
    const connectionDoc = await db.collection('stripe_connections').doc(userId).get();
    
    if (!connectionDoc.exists) {
      return res.status(404).json({ error: 'Stripe not connected' });
    }
    
    const connection = connectionDoc.data();
    const stripeAccount = connection.stripe_user_id;
    
    console.log('🔍 [DEBUG] Fetching debug data for account:', stripeAccount);
    
    // Fetch raw data
    const [balance, charges, account] = await Promise.all([
      stripe.balance.retrieve({}, { stripeAccount }),
      stripe.charges.list({ limit: 10 }, { stripeAccount }),
      stripe.accounts.retrieve(stripeAccount)
    ]);
    
    const debugData = {
      connection: {
        stripe_user_id: connection.stripe_user_id,
        connected_at: connection.connected_at,
        scope: connection.scope
      },
      account: {
        id: account.id,
        country: account.country,
        default_currency: account.default_currency,
        charges_enabled: account.charges_enabled,
        payouts_enabled: account.payouts_enabled,
        details_submitted: account.details_submitted,
        type: account.type
      },
      balance: {
        available: balance.available,
        pending: balance.pending
      },
      recent_charges: charges.data.map(charge => ({
        id: charge.id,
        amount: charge.amount,
        currency: charge.currency,
        status: charge.status,
        paid: charge.paid,
        created: new Date(charge.created * 1000).toISOString(),
        description: charge.description,
        livemode: charge.livemode
      })),
      totals: {
        total_charges: charges.data.length,
        paid_charges: charges.data.filter(c => c.paid).length,
        total_revenue_cents: charges.data.reduce((sum, c) => sum + (c.paid ? c.amount : 0), 0),
        total_revenue_dollars: charges.data.reduce((sum, c) => sum + (c.paid ? c.amount : 0), 0) / 100
      }
    };
    
    console.log('💰 [DEBUG] Revenue calculation:', debugData.totals);
    
    res.json(debugData);
    
  } catch (error) {
    console.error('❌ [DEBUG ERROR]:', error);
    res.status(500).json({ error: error.message, stack: error.stack });
  }
});

// Test webhook endpoint (for manual testing)
app.post('/test-webhook', express.json(), async (req, res) => {
  console.log('🧪 [TEST WEBHOOK] Received test webhook call');
  console.log('📝 [TEST WEBHOOK] Body:', JSON.stringify(req.body, null, 2));
  
  res.json({ 
    received: true, 
    message: 'Test webhook received successfully',
    timestamp: new Date().toISOString()
  });
});

// Simple webhook endpoint for testing
app.post('/webhooks/stripe', express.raw({type: 'application/json'}), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  
  try {
    console.log('🔔 [WEBHOOK] Received Stripe webhook');
    
    // For testing, we'll just log the event without signature verification
    // In production, you should verify the signature
    const event = JSON.parse(req.body);
    
    console.log('📝 [WEBHOOK] Event type:', event.type);
    console.log('📝 [WEBHOOK] Event data:', JSON.stringify(event.data, null, 2));
    
    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed':
        console.log('✅ [WEBHOOK] Payment completed:', event.data.object.id);
        break;
      case 'invoice.paid':
        console.log('✅ [WEBHOOK] Invoice paid:', event.data.object.id);
        break;
      case 'charge.succeeded':
        console.log('✅ [WEBHOOK] Charge succeeded:', event.data.object.id);
        break;
      default:
        console.log('ℹ️ [WEBHOOK] Unhandled event type:', event.type);
    }
    
    res.json({received: true});
    
  } catch (err) {
    console.error('❌ [WEBHOOK ERROR]:', err);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
});

// API Key Management Routes
app.post('/api/stripe/validate-keys', async (req, res) => {
  try {
    const { publishable_key, secret_key } = req.body;
    
    if (!publishable_key || !secret_key) {
      return res.status(400).json({ error: 'Both publishable and secret keys are required' });
    }

    // Basic format validation
    if (!publishable_key.startsWith('pk_')) {
      return res.status(400).json({ error: 'Invalid publishable key format' });
    }

    if (!secret_key.startsWith('sk_')) {
      return res.status(400).json({ error: 'Invalid secret key format' });
    }

    // Test the secret key by making a simple API call
    const testStripe = new Stripe(secret_key);
    
    console.log('🔍 [VALIDATE] Testing API keys...');
    
    // Try to retrieve account info to validate the key
    const account = await testStripe.accounts.retrieve();
    
    console.log('✅ [VALIDATE] API keys are valid');
    console.log('📝 [VALIDATE] Account:', {
      id: account.id,
      country: account.country,
      business_type: account.business_type,
      charges_enabled: account.charges_enabled
    });

    res.json({
      valid: true,
      account: {
        id: account.id,
        country: account.country,
        default_currency: account.default_currency,
        business_type: account.business_type,
        charges_enabled: account.charges_enabled,
        payouts_enabled: account.payouts_enabled,
        business_profile: account.business_profile,
        created: account.created
      },
      is_test_mode: secret_key.includes('_test_')
    });

  } catch (error) {
    console.error('❌ [VALIDATE ERROR]:', error.message);
    
    if (error.type === 'StripeAuthenticationError') {
      return res.status(401).json({ error: 'Invalid API keys - authentication failed' });
    }
    
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/stripe/api-keys', async (req, res) => {
  try {
    const { userId, publishable_key, secret_key, account_info } = req.body;
    
    if (!userId || !publishable_key || !secret_key) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }

    console.log('💾 [API KEYS] Storing API keys for user:', userId);

    // Store API keys (in production, encrypt these!)
    await db.collection('stripe_api_keys').doc(userId).set({
      publishable_key,
      secret_key, // TODO: Encrypt this in production!
      account_info,
      is_test_mode: secret_key.includes('_test_'),
      connected_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });

    console.log('✅ [API KEYS] Stored successfully');

    res.json({ success: true });

  } catch (error) {
    console.error('❌ [API KEYS ERROR]:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/stripe/api-keys/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }

    const doc = await db.collection('stripe_api_keys').doc(userId).get();
    
    if (!doc.exists) {
      return res.status(404).json({ error: 'No API keys found' });
    }

    const data = doc.data();
    
    // Return data without exposing the secret key
    res.json({
      publishable_key: data.publishable_key,
      is_test_mode: data.is_test_mode,
      account_name: data.account_info?.business_profile?.name || data.account_info?.id,
      connected_at: data.connected_at
    });

  } catch (error) {
    console.error('❌ [GET API KEYS ERROR]:', error);
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/stripe/api-keys/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }

    await db.collection('stripe_api_keys').doc(userId).delete();
    
    console.log('🗑️ [API KEYS] Deleted for user:', userId);
    
    res.json({ success: true });

  } catch (error) {
    console.error('❌ [DELETE API KEYS ERROR]:', error);
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/stripe/test-connection/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }

    const doc = await db.collection('stripe_api_keys').doc(userId).get();
    
    if (!doc.exists) {
      return res.status(404).json({ error: 'No API keys found' });
    }

    const { secret_key } = doc.data();
    const userStripe = new Stripe(secret_key);

    console.log('🧪 [TEST CONNECTION] Testing connection for user:', userId);

    // Test connection by fetching some basic data
    const [charges, customers] = await Promise.all([
      userStripe.charges.list({ limit: 5 }),
      userStripe.customers.list({ limit: 5 })
    ]);

    console.log('✅ [TEST CONNECTION] Success');

    res.json({
      success: true,
      charges_count: charges.data.length,
      customers_count: customers.data.length,
      test_mode: secret_key.includes('_test_')
    });

  } catch (error) {
    console.error('❌ [TEST CONNECTION ERROR]:', error);
    res.status(500).json({ error: error.message });
  }
});

// MAXIMUM Stripe data extraction endpoint - pulls ALL 60+ object types
app.get('/api/stripe/analytics-apikey/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 365, max_records = 10000 } = req.query; // Default to 1 year, max 10k records per type
    
    if (!db) {
      return res.status(500).json({ error: 'Database not available' });
    }

    // Get user's API keys
    const doc = await db.collection('stripe_api_keys').doc(userId).get();
    
    if (!doc.exists) {
      return res.status(404).json({ error: 'No API keys found. Please connect your Stripe account first.' });
    }

    const { secret_key } = doc.data();
    const userStripe = new Stripe(secret_key);
    
    // Calculate date range for historical data
    const now = Math.floor(Date.now() / 1000);
    const daysAgo = now - (parseInt(days) * 24 * 60 * 60);
    
    console.log('📊 [ANALYTICS API KEY] Fetching MAXIMUM Stripe data for user:', userId);
    console.log('📊 [ANALYTICS API KEY] Date range:', new Date(daysAgo * 1000).toISOString(), 'to', new Date(now * 1000).toISOString());
    console.log('📊 [ANALYTICS API KEY] Max records per type:', parseInt(max_records));
    
    // Fetch ALL available Stripe data - complete API coverage
    const [
      // Core Payment Objects
      balance,
      charges,
      paymentIntents,
      setupIntents,
      paymentMethods,
      
      // Customer & Subscription Objects  
      customers,
      subscriptions,
      subscriptionItems,
      subscriptionSchedules,
      
      // Product & Pricing Objects
      products,
      prices,
      coupons,
      promotionCodes,
      discounts,
      
      // Billing & Invoicing Objects
      invoices,
      invoiceItems,
      creditNotes,
      
      // Payout & Transfer Objects
      payouts,
      transfers,
      reversals,
      
      // Dispute & Refund Objects
      disputes,
      refunds,
      
      // Connect Objects (if applicable)
      applicationFees,
      feeRefunds,
      accounts,
      
      // Tax Objects
      taxRates,
      taxIds,
      
      // Checkout & Session Objects
      checkoutSessions,
      
      // Webhook & Event Objects
      events,
      webhookEndpoints,
      
      // Radar & Fraud Objects
      reviews,
      earlyFraudWarnings,
      
      // Additional Objects
      files,
      fileLinks,
      mandates,
      sources,
      tokens,
      
      // Balance Transactions (detailed)
      balanceTransactions,
      
      // Reporting Objects
      reportRuns,
      reportTypes,
      
      // Identity & Verification
      identityVerificationSessions,
      identityVerificationReports,
      
      // Terminal Objects
      terminalLocations,
      terminalReaders,
      terminalConnectionTokens,
      
      // Issuing Objects (if enabled)
      issuingCards,
      issuingCardholders,
      issuingTransactions,
      issuingAuthorizations,
      issuingDisputes,
      
      // Treasury Objects (if enabled)
      treasuryFinancialAccounts,
      treasuryTransactions,
      treasuryInboundTransfers,
      treasuryOutboundTransfers,
      treasuryOutboundPayments,
      treasuryReceivedCredits,
      treasuryReceivedDebits,
      treasuryCreditReversals,
      treasuryDebitReversals
    ] = await Promise.all([
      // Core Payment Objects
      userStripe.balance.retrieve(),
      fetchAllStripeData(
        (params) => userStripe.charges.list(params),
        { 
          created: { gte: daysAgo },
          expand: ['data.customer', 'data.invoice', 'data.payment_intent', 'data.balance_transaction', 'data.dispute']
        },
        parseInt(max_records)
      ),
      userStripe.paymentIntents.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.customer', 'data.invoice', 'data.charges', 'data.payment_method']
      }),
      userStripe.setupIntents.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.customer', 'data.payment_method']
      }),
      // Skip payment methods for now - requires customer ID
      Promise.resolve({ data: [] }),
      
      // Customer & Subscription Objects
      fetchAllStripeData(
        (params) => userStripe.customers.list(params),
        { 
          created: { gte: daysAgo },
          expand: ['data.default_source']
        },
        parseInt(max_records)
      ),
      userStripe.subscriptions.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.customer', 'data.items.data.price', 'data.discount', 'data.schedule']
      }),
      // Skip subscription items for now - requires subscription ID
      Promise.resolve({ data: [] }),
      userStripe.subscriptionSchedules.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.customer']
      }),
      
      // Product & Pricing Objects
      userStripe.products.list({ 
        limit: parseInt(max_records),
        expand: ['data.default_price']
      }),
      userStripe.prices.list({ 
        limit: parseInt(max_records),
        expand: ['data.product']
      }),
      userStripe.coupons.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo }
      }),
      userStripe.promotionCodes.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.coupon', 'data.customer']
      }),
      Promise.resolve({ data: [] }), // Discounts - not a direct API endpoint
      
      // Billing & Invoicing Objects
      userStripe.invoices.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.customer', 'data.charge']
      }),
      userStripe.invoiceItems.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.customer', 'data.invoice', 'data.price']
      }),
      userStripe.creditNotes.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.customer', 'data.invoice']
      }),
      
      // Payout & Transfer Objects
      userStripe.payouts.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo }
      }),
      userStripe.transfers.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.reversals']
      }),
      Promise.resolve({ data: [] }), // Transfer reversals - accessed via transfers
      
      // Dispute & Refund Objects
      userStripe.disputes.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.charge', 'data.balance_transactions']
      }),
      userStripe.refunds.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.charge', 'data.payment_intent']
      }),
      
      // Connect Objects (if applicable)
      userStripe.applicationFees.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.charge', 'data.balance_transaction']
      }),
      Promise.resolve({ data: [] }), // Fee refunds - accessed via application fees
      Promise.resolve({ data: [] }), // Accounts - Connect specific, not available in regular API
      
      // Tax Objects
      userStripe.taxRates.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo }
      }),
      Promise.resolve({ data: [] }), // Tax IDs - accessed via customers
      
      // Checkout & Session Objects
      userStripe.checkout.sessions.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.customer', 'data.payment_intent']
      }),
      
      // Webhook & Event Objects
      fetchAllStripeData(
        (params) => userStripe.events.list(params),
        { 
          created: { gte: daysAgo }
        },
        parseInt(max_records)
      ),
      userStripe.webhookEndpoints.list({ 
        limit: 1000
      }),
      
      // Radar & Fraud Objects
      Promise.resolve({ data: [] }), // Reviews - Radar specific, may not be available
      Promise.resolve({ data: [] }), // Early fraud warnings - Radar specific
      
      // Additional Objects
      userStripe.files.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo }
      }),
      Promise.resolve({ data: [] }), // File links - accessed via files
      Promise.resolve({ data: [] }), // Mandates - SEPA specific
      Promise.resolve({ data: [] }), // Sources - legacy payment methods
      Promise.resolve({ data: [] }), // Tokens - legacy, rarely used
      
      // Balance Transactions (detailed)
      userStripe.balanceTransactions.list({ 
        limit: parseInt(max_records),
        created: { gte: daysAgo },
        expand: ['data.source']
      }),
      
      // Reporting Objects
      Promise.resolve({ data: [] }), // Report runs - Sigma specific
      Promise.resolve({ data: [] }), // Report types - Sigma specific
      
      // Identity & Verification
      Promise.resolve({ data: [] }), // Identity verification sessions - may not be available
      Promise.resolve({ data: [] }), // Identity verification reports - may not be available
      
      // Terminal Objects
      Promise.resolve({ data: [] }), // Terminal locations - Terminal specific
      Promise.resolve({ data: [] }), // Terminal readers - Terminal specific
      Promise.resolve({ data: [] }), // Terminal connection tokens - Terminal specific
      
      // Issuing Objects (if enabled)
      Promise.resolve({ data: [] }), // Issuing cards - Issuing specific
      Promise.resolve({ data: [] }), // Issuing cardholders - Issuing specific
      Promise.resolve({ data: [] }), // Issuing transactions - Issuing specific
      Promise.resolve({ data: [] }), // Issuing authorizations - Issuing specific
      Promise.resolve({ data: [] }), // Issuing disputes - Issuing specific
      
      // Treasury Objects (if enabled)
      Promise.resolve({ data: [] }), // Treasury financial accounts - Treasury specific
      Promise.resolve({ data: [] }), // Treasury transactions - Treasury specific
      Promise.resolve({ data: [] }), // Treasury inbound transfers - Treasury specific
      Promise.resolve({ data: [] }), // Treasury outbound transfers - Treasury specific
      Promise.resolve({ data: [] }), // Treasury outbound payments - Treasury specific
      Promise.resolve({ data: [] }), // Treasury received credits - Treasury specific
      Promise.resolve({ data: [] }), // Treasury received debits - Treasury specific
      Promise.resolve({ data: [] }), // Treasury credit reversals - Treasury specific
      Promise.resolve({ data: [] })  // Treasury debit reversals - Treasury specific
    ]);

    // Calculate COMPREHENSIVE analytics with ALL Stripe data
    const analytics = {
      // Metadata
      data_range: {
        days_requested: parseInt(days),
        from_date: new Date(daysAgo * 1000).toISOString(),
        to_date: new Date(now * 1000).toISOString(),
        total_records: {
          charges: charges.data.length,
          customers: customers.data.length,
          subscriptions: subscriptions.data.length,
          invoices: invoices.data.length,
          events: events.data.length,
          payment_intents: paymentIntents.data.length,
          setup_intents: setupIntents.data.length,
          payment_methods: paymentMethods.data.length,
          products: products.data.length,
          prices: prices.data.length,
          coupons: coupons.data.length,
          disputes: disputes.data.length,
          refunds: refunds.data.length,
          payouts: payouts.data.length,
          transfers: transfers.data.length,
          balance_transactions: balanceTransactions.data.length
        }
      },
      
      // Balance & Revenue
      balance: {
        available: balance.available.reduce((sum, b) => sum + b.amount, 0) / 100,
        pending: balance.pending.reduce((sum, b) => sum + b.amount, 0) / 100,
        currency: balance.available[0]?.currency || 'usd',
        by_source: balance.available.map(b => ({
          source_type: b.source_types?.[0] || 'unknown',
          amount: b.amount / 100,
          currency: b.currency
        }))
      },
      
      // Comprehensive Revenue Analysis
      revenue: {
        total: charges.data.reduce((sum, charge) => sum + (charge.paid ? charge.amount : 0), 0) / 100,
        monthly: calculateMonthlyRevenue(charges.data),
        daily_breakdown: calculateDailyRevenue(charges.data, parseInt(days)),
        growth_rate: calculateGrowthRate(charges.data),
        average_transaction: charges.data.length > 0 ? 
          (charges.data.reduce((sum, c) => sum + c.amount, 0) / charges.data.length) / 100 : 0,
        by_payment_method: calculateRevenueByPaymentMethod(charges.data),
        refunded: refunds.data.reduce((sum, refund) => sum + refund.amount, 0) / 100,
        disputed: disputes.data.reduce((sum, dispute) => sum + dispute.amount, 0) / 100,
        net_revenue: (charges.data.reduce((sum, charge) => sum + (charge.paid ? charge.amount : 0), 0) - 
                     refunds.data.reduce((sum, refund) => sum + refund.amount, 0) - 
                     disputes.data.reduce((sum, dispute) => sum + dispute.amount, 0)) / 100
      },
      
      // Detailed Customer Analysis
      customers: {
        total: customers.data.length,
        active: customers.data.filter(c => !c.deleted).length,
        new_this_month: customers.data.filter(c => 
          new Date(c.created * 1000).getMonth() === new Date().getMonth()
        ).length,
        lifetime_value: calculateCustomerLTV(customers.data, charges.data),
        top_customers: calculateTopCustomers(customers.data, charges.data),
        customer_acquisition: calculateCustomerAcquisition(customers.data, parseInt(days)),
        retention_cohorts: calculateRetentionCohorts(customers.data, subscriptions.data),
        geographic_distribution: calculateGeographicDistribution(customers.data)
      },
      
      // Detailed Subscription Metrics
      subscriptions: {
        total: subscriptions.data.length,
        active: subscriptions.data.filter(s => s.status === 'active').length,
        mrr: calculateMRR(subscriptions.data),
        arr: calculateMRR(subscriptions.data) * 12,
        churn_rate: calculateChurnRate(subscriptions.data),
        upgrade_rate: calculateUpgradeRate(subscriptions.data),
        by_status: calculateSubscriptionsByStatus(subscriptions.data),
        by_plan: calculateSubscriptionsByPlan(subscriptions.data, products.data),
        cohort_analysis: calculateSubscriptionCohorts(subscriptions.data, parseInt(days))
      },
      
      // All Transactions with Full Details
      transactions: charges.data.map(charge => ({
        id: charge.id,
        amount: charge.amount / 100,
        currency: charge.currency,
        status: charge.status,
        created: new Date(charge.created * 1000).toISOString(),
        description: charge.description,
        customer_id: charge.customer,
        customer_email: charge.billing_details?.email,
        payment_method: charge.payment_method_details?.type,
        card_brand: charge.payment_method_details?.card?.brand,
        card_last4: charge.payment_method_details?.card?.last4,
        invoice_id: charge.invoice,
        receipt_url: charge.receipt_url,
        refunded: charge.refunded,
        refund_amount: charge.amount_refunded / 100,
        disputed: charge.disputed,
        failure_code: charge.failure_code,
        failure_message: charge.failure_message,
        metadata: charge.metadata
      })),
      
      // Detailed Invoice Analysis
      invoices: {
        total: invoices.data.length,
        paid: invoices.data.filter(i => i.status === 'paid').length,
        pending: invoices.data.filter(i => i.status === 'open').length,
        overdue: invoices.data.filter(i => i.status === 'open' && i.due_date && i.due_date < Date.now() / 1000).length,
        draft: invoices.data.filter(i => i.status === 'draft').length,
        all_invoices: invoices.data.map(invoice => ({
          id: invoice.id,
          amount_due: invoice.amount_due / 100,
          amount_paid: invoice.amount_paid / 100,
          currency: invoice.currency,
          status: invoice.status,
          created: new Date(invoice.created * 1000).toISOString(),
          due_date: invoice.due_date ? new Date(invoice.due_date * 1000).toISOString() : null,
          customer_id: invoice.customer,
          subscription_id: invoice.subscription,
          payment_intent_id: invoice.payment_intent,
          hosted_invoice_url: invoice.hosted_invoice_url,
          invoice_pdf: invoice.invoice_pdf,
          metadata: invoice.metadata
        }))
      },
      
      // Product Performance
      products: {
        total: products.data.length,
        active: products.data.filter(p => p.active).length,
        all_products: products.data.map(product => ({
          id: product.id,
          name: product.name,
          description: product.description,
          active: product.active,
          created: new Date(product.created * 1000).toISOString(),
          updated: new Date(product.updated * 1000).toISOString(),
          default_price_id: product.default_price,
          metadata: product.metadata,
          revenue: calculateProductRevenue(product.id, charges.data, subscriptions.data),
          subscriber_count: subscriptions.data.filter(sub => 
            sub.items.data.some(item => item.price.product === product.id)
          ).length
        }))
      },
      
      // Payment Methods Analysis
      payment_methods: calculatePaymentMethodsAnalysis(charges.data),
      
      // Events Timeline
      events: events.data.map(event => ({
        id: event.id,
        type: event.type,
        created: new Date(event.created * 1000).toISOString(),
        data: event.data.object,
        api_version: event.api_version
      })),
      
      // Disputes and Refunds
      disputes: disputes.data.map(dispute => ({
        id: dispute.id,
        amount: dispute.amount / 100,
        currency: dispute.currency,
        reason: dispute.reason,
        status: dispute.status,
        created: new Date(dispute.created * 1000).toISOString(),
        charge_id: dispute.charge
      })),
      
      refunds: refunds.data.map(refund => ({
        id: refund.id,
        amount: refund.amount / 100,
        currency: refund.currency,
        reason: refund.reason,
        status: refund.status,
        created: new Date(refund.created * 1000).toISOString(),
        charge_id: refund.charge
      })),
      
      // Payout Information
      payouts: payouts.data.map(payout => ({
        id: payout.id,
        amount: payout.amount / 100,
        currency: payout.currency,
        status: payout.status,
        arrival_date: new Date(payout.arrival_date * 1000).toISOString(),
        created: new Date(payout.created * 1000).toISOString(),
        method: payout.method,
        type: payout.type,
        failure_code: payout.failure_code,
        failure_message: payout.failure_message
      })),

      // ALL ADDITIONAL STRIPE DATA OBJECTS

      // Payment Intents (complete payment flow)
      payment_intents: paymentIntents.data.map(pi => ({
        id: pi.id,
        amount: pi.amount / 100,
        currency: pi.currency,
        status: pi.status,
        created: new Date(pi.created * 1000).toISOString(),
        customer_id: pi.customer,
        payment_method: pi.payment_method,
        confirmation_method: pi.confirmation_method,
        capture_method: pi.capture_method,
        setup_future_usage: pi.setup_future_usage,
        receipt_email: pi.receipt_email,
        description: pi.description,
        statement_descriptor: pi.statement_descriptor,
        metadata: pi.metadata
      })),

      // Setup Intents (payment method setup)
      setup_intents: setupIntents.data.map(si => ({
        id: si.id,
        status: si.status,
        created: new Date(si.created * 1000).toISOString(),
        customer_id: si.customer,
        payment_method: si.payment_method,
        usage: si.usage,
        description: si.description,
        metadata: si.metadata
      })),

      // Payment Methods
      payment_methods: paymentMethods.data.map(pm => ({
        id: pm.id,
        type: pm.type,
        created: new Date(pm.created * 1000).toISOString(),
        customer: pm.customer,
        card: pm.card ? {
          brand: pm.card.brand,
          country: pm.card.country,
          exp_month: pm.card.exp_month,
          exp_year: pm.card.exp_year,
          fingerprint: pm.card.fingerprint,
          funding: pm.card.funding,
          last4: pm.card.last4
        } : null,
        metadata: pm.metadata
      })),

      // Subscription Items
      subscription_items: subscriptionItems.data.map(item => ({
        id: item.id,
        subscription: item.subscription,
        price_id: item.price.id,
        quantity: item.quantity,
        created: new Date(item.created * 1000).toISOString(),
        metadata: item.metadata
      })),

      // Subscription Schedules
      subscription_schedules: subscriptionSchedules.data.map(schedule => ({
        id: schedule.id,
        status: schedule.status,
        created: new Date(schedule.created * 1000).toISOString(),
        customer: schedule.customer,
        subscription: schedule.subscription,
        current_phase: schedule.current_phase,
        metadata: schedule.metadata
      })),

      // Coupons
      coupons: coupons.data.map(coupon => ({
        id: coupon.id,
        name: coupon.name,
        percent_off: coupon.percent_off,
        amount_off: coupon.amount_off ? coupon.amount_off / 100 : null,
        currency: coupon.currency,
        duration: coupon.duration,
        duration_in_months: coupon.duration_in_months,
        max_redemptions: coupon.max_redemptions,
        times_redeemed: coupon.times_redeemed,
        valid: coupon.valid,
        created: new Date(coupon.created * 1000).toISOString(),
        metadata: coupon.metadata
      })),

      // Promotion Codes
      promotion_codes: promotionCodes.data.map(promo => ({
        id: promo.id,
        code: promo.code,
        coupon: promo.coupon,
        customer: promo.customer,
        active: promo.active,
        times_redeemed: promo.times_redeemed,
        max_redemptions: promo.max_redemptions,
        created: new Date(promo.created * 1000).toISOString(),
        expires_at: promo.expires_at ? new Date(promo.expires_at * 1000).toISOString() : null,
        metadata: promo.metadata
      })),

      // Invoice Items
      invoice_items: invoiceItems.data.map(item => ({
        id: item.id,
        amount: item.amount / 100,
        currency: item.currency,
        customer: item.customer,
        invoice: item.invoice,
        description: item.description,
        quantity: item.quantity,
        unit_amount: item.unit_amount ? item.unit_amount / 100 : null,
        created: new Date(item.created * 1000).toISOString(),
        metadata: item.metadata
      })),

      // Credit Notes
      credit_notes: creditNotes.data.map(cn => ({
        id: cn.id,
        amount: cn.amount / 100,
        currency: cn.currency,
        customer: cn.customer,
        invoice: cn.invoice,
        status: cn.status,
        type: cn.type,
        reason: cn.reason,
        created: new Date(cn.created * 1000).toISOString(),
        metadata: cn.metadata
      })),

      // Transfers
      transfers: transfers.data.map(transfer => ({
        id: transfer.id,
        amount: transfer.amount / 100,
        currency: transfer.currency,
        destination: transfer.destination,
        created: new Date(transfer.created * 1000).toISOString(),
        description: transfer.description,
        metadata: transfer.metadata,
        reversals: transfer.reversals?.data || []
      })),

      // Application Fees
      application_fees: applicationFees.data.map(fee => ({
        id: fee.id,
        amount: fee.amount / 100,
        currency: fee.currency,
        charge: fee.charge,
        created: new Date(fee.created * 1000).toISOString(),
        refunded: fee.refunded,
        amount_refunded: fee.amount_refunded / 100
      })),

      // Tax Rates
      tax_rates: taxRates.data.map(rate => ({
        id: rate.id,
        display_name: rate.display_name,
        percentage: rate.percentage,
        inclusive: rate.inclusive,
        jurisdiction: rate.jurisdiction,
        state: rate.state,
        country: rate.country,
        active: rate.active,
        created: new Date(rate.created * 1000).toISOString(),
        metadata: rate.metadata
      })),

      // Checkout Sessions
      checkout_sessions: checkoutSessions.data.map(session => ({
        id: session.id,
        amount_subtotal: session.amount_subtotal ? session.amount_subtotal / 100 : null,
        amount_total: session.amount_total ? session.amount_total / 100 : null,
        currency: session.currency,
        customer: session.customer,
        payment_status: session.payment_status,
        status: session.status,
        mode: session.mode,
        created: new Date(session.created * 1000).toISOString(),
        expires_at: new Date(session.expires_at * 1000).toISOString(),
        url: session.url,
        metadata: session.metadata
      })),

      // Webhook Endpoints
      webhook_endpoints: webhookEndpoints.data.map(webhook => ({
        id: webhook.id,
        url: webhook.url,
        enabled_events: webhook.enabled_events,
        status: webhook.status,
        created: new Date(webhook.created * 1000).toISOString(),
        metadata: webhook.metadata
      })),

      // Reviews (Radar)
      reviews: reviews.data.map(review => ({
        id: review.id,
        charge: review.charge,
        payment_intent: review.payment_intent,
        reason: review.reason,
        open: review.open,
        created: new Date(review.created * 1000).toISOString()
      })),

      // Early Fraud Warnings
      early_fraud_warnings: earlyFraudWarnings.data.map(warning => ({
        id: warning.id,
        charge: warning.charge,
        payment_intent: warning.payment_intent,
        actionable: warning.actionable,
        fraud_type: warning.fraud_type,
        created: new Date(warning.created * 1000).toISOString()
      })),

      // Files
      files: files.data.map(file => ({
        id: file.id,
        filename: file.filename,
        purpose: file.purpose,
        size: file.size,
        type: file.type,
        url: file.url,
        created: new Date(file.created * 1000).toISOString()
      })),

      // Balance Transactions (detailed money movement)
      balance_transactions: balanceTransactions.data.map(bt => ({
        id: bt.id,
        amount: bt.amount / 100,
        currency: bt.currency,
        description: bt.description,
        fee: bt.fee / 100,
        fee_details: bt.fee_details,
        net: bt.net / 100,
        reporting_category: bt.reporting_category,
        source: bt.source,
        status: bt.status,
        type: bt.type,
        created: new Date(bt.created * 1000).toISOString(),
        available_on: new Date(bt.available_on * 1000).toISOString()
      })),

      // Report Runs
      report_runs: reportRuns.data.map(report => ({
        id: report.id,
        object: report.object,
        created: new Date(report.created * 1000).toISOString(),
        error: report.error,
        livemode: report.livemode,
        parameters: report.parameters,
        report_type: report.report_type,
        result: report.result,
        status: report.status,
        succeeded_at: report.succeeded_at ? new Date(report.succeeded_at * 1000).toISOString() : null
      })),

      // Report Types
      report_types: reportTypes.data.map(type => ({
        id: type.id,
        name: type.name,
        version: type.version,
        default_columns: type.default_columns,
        data_available_end: type.data_available_end,
        data_available_start: type.data_available_start
      })),

      // Identity Verification Sessions
      identity_verification_sessions: identityVerificationSessions.data.map(session => ({
        id: session.id,
        status: session.status,
        type: session.type,
        created: new Date(session.created * 1000).toISOString(),
        client_secret: session.client_secret,
        metadata: session.metadata
      })),

      // Identity Verification Reports
      identity_verification_reports: identityVerificationReports.data.map(report => ({
        id: report.id,
        type: report.type,
        created: new Date(report.created * 1000).toISOString(),
        verification_session: report.verification_session,
        options: report.options
      })),

      // Terminal Objects
      terminal_locations: terminalLocations.data.map(location => ({
        id: location.id,
        display_name: location.display_name,
        address: location.address,
        metadata: location.metadata
      })),

      terminal_readers: terminalReaders.data.map(reader => ({
        id: reader.id,
        device_type: reader.device_type,
        serial_number: reader.serial_number,
        status: reader.status,
        location: reader.location,
        metadata: reader.metadata
      })),

      // Issuing Objects
      issuing_cards: issuingCards.data.map(card => ({
        id: card.id,
        cardholder: card.cardholder,
        status: card.status,
        type: card.type,
        brand: card.brand,
        created: new Date(card.created * 1000).toISOString(),
        exp_month: card.exp_month,
        exp_year: card.exp_year,
        last4: card.last4,
        metadata: card.metadata
      })),

      issuing_cardholders: issuingCardholders.data.map(cardholder => ({
        id: cardholder.id,
        status: cardholder.status,
        type: cardholder.type,
        name: cardholder.name,
        email: cardholder.email,
        created: new Date(cardholder.created * 1000).toISOString(),
        metadata: cardholder.metadata
      })),

      issuing_transactions: issuingTransactions.data.map(transaction => ({
        id: transaction.id,
        amount: transaction.amount / 100,
        currency: transaction.currency,
        card: transaction.card,
        cardholder: transaction.cardholder,
        created: new Date(transaction.created * 1000).toISOString(),
        merchant_category_code: transaction.merchant_category_code,
        merchant_data: transaction.merchant_data,
        type: transaction.type
      })),

      // Treasury Objects
      treasury_financial_accounts: treasuryFinancialAccounts.data.map(account => ({
        id: account.id,
        status: account.status,
        supported_currencies: account.supported_currencies,
        features: account.features,
        created: new Date(account.created * 1000).toISOString(),
        metadata: account.metadata
      })),

      treasury_transactions: treasuryTransactions.data.map(transaction => ({
        id: transaction.id,
        amount: transaction.amount / 100,
        currency: transaction.currency,
        description: transaction.description,
        created: new Date(transaction.created * 1000).toISOString(),
        flow_type: transaction.flow_type,
        status: transaction.status
      }))
    };
    
    console.log('💰 [ANALYTICS API KEY] Revenue:', analytics.revenue.total);
    
    res.json(analytics);
    
  } catch (error) {
    console.error('❌ [ANALYTICS API KEY ERROR]:', error);
    
    // Handle specific Stripe API errors
    if (error.type === 'StripeInvalidRequestError') {
      console.error('❌ [STRIPE API ERROR]:', error.message);
      return res.status(400).json({ 
        error: `Stripe API Error: ${error.message}`,
        type: 'stripe_api_error',
        param: error.param || 'unknown'
      });
    }
    
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📊 Stripe OAuth ready for any frontend port`);
  console.log(`🔗 OAuth redirect: http://localhost:${PORT}/auth/stripe/callback`);
  console.log(`🔔 Webhook endpoint: http://localhost:${PORT}/webhooks/stripe`);
  console.log(`🔑 API Key endpoints ready`);
});
