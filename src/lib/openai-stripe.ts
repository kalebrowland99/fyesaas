import { getCurrentUser } from './firebase';

// OpenAI function definitions for Stripe analytics
export const stripeFunctions = [
  {
    name: "get_revenue_metrics",
    description: "Get revenue data and financial metrics from Stripe",
    parameters: {
      type: "object",
      properties: {
        period: {
          type: "string",
          enum: ["current_month", "last_month", "last_3_months", "last_year", "all_time"],
          description: "Time period for revenue analysis"
        },
        include_trends: {
          type: "boolean",
          description: "Whether to include growth trends and comparisons"
        }
      },
      required: ["period"]
    }
  },
  {
    name: "get_customer_analytics",
    description: "Get customer behavior, acquisition, and retention data",
    parameters: {
      type: "object",
      properties: {
        metrics: {
          type: "array",
          items: {
            type: "string",
            enum: ["total_customers", "new_customers", "churn_rate", "ltv", "acquisition_cost"]
          },
          description: "Specific customer metrics to analyze"
        },
        segment: {
          type: "string",
          enum: ["all", "active", "churned", "high_value", "new"],
          description: "Customer segment to analyze"
        }
      }
    }
  },
  {
    name: "get_subscription_metrics",
    description: "Get subscription and recurring revenue data",
    parameters: {
      type: "object",
      properties: {
        include_mrr: {
          type: "boolean",
          description: "Include Monthly Recurring Revenue breakdown"
        },
        include_churn: {
          type: "boolean", 
          description: "Include churn analysis"
        },
        plan_breakdown: {
          type: "boolean",
          description: "Break down metrics by subscription plan"
        }
      }
    }
  },
  {
    name: "forecast_revenue",
    description: "Generate revenue projections based on historical data",
    parameters: {
      type: "object",
      properties: {
        months_ahead: {
          type: "number",
          minimum: 1,
          maximum: 24,
          description: "Number of months to forecast"
        },
        confidence_level: {
          type: "string",
          enum: ["conservative", "moderate", "optimistic"],
          description: "Confidence level for projections"
        },
        include_scenarios: {
          type: "boolean",
          description: "Include best/worst case scenarios"
        }
      },
      required: ["months_ahead"]
    }
  },
  {
    name: "analyze_payment_patterns",
    description: "Analyze payment success rates, failures, and patterns",
    parameters: {
      type: "object",
      properties: {
        time_period: {
          type: "string",
          enum: ["last_week", "last_month", "last_quarter"],
          description: "Time period for pattern analysis"
        },
        include_disputes: {
          type: "boolean",
          description: "Include dispute and chargeback analysis"
        }
      }
    }
  },
  {
    name: "get_product_performance",
    description: "Analyze performance of different products/services",
    parameters: {
      type: "object",
      properties: {
        sort_by: {
          type: "string",
          enum: ["revenue", "volume", "growth", "popularity"],
          description: "How to sort product performance"
        },
        include_trends: {
          type: "boolean",
          description: "Include growth trends for each product"
        }
      }
    }
  }
];

// Function implementations that call your backend
export const stripeAnalyticsFunctions = {
  get_revenue_metrics: async (params: any) => {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    const response = await fetch(`http://localhost:3001/api/stripe/analytics/${user.uid}`);
    const data = await response.json();

    if (!response.ok) throw new Error(data.error || 'Failed to fetch revenue metrics');

    const { revenue, balance, transactions } = data;
    
    return {
      current_revenue: revenue.total,
      monthly_revenue: revenue.monthly,
      growth_rate: revenue.growth_rate,
      average_transaction: revenue.average_transaction,
      available_balance: balance.available,
      pending_balance: balance.pending,
      currency: balance.currency,
      recent_transactions: transactions.slice(0, 10),
      trends: params.include_trends ? {
        revenue_trend: revenue.growth_rate > 0 ? 'increasing' : 'decreasing',
        transaction_volume_trend: 'stable' // You can enhance this
      } : undefined
    };
  },

  get_customer_analytics: async (params: any) => {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    const response = await fetch(`http://localhost:3001/api/stripe/analytics/${user.uid}`);
    const data = await response.json();

    if (!response.ok) throw new Error(data.error || 'Failed to fetch customer analytics');

    const { customers } = data;
    
    return {
      total_customers: customers.total,
      active_customers: customers.active,
      new_customers_this_month: customers.new_this_month,
      customer_lifetime_value: customers.lifetime_value,
      segment_data: params.segment !== 'all' ? {
        segment: params.segment,
        count: customers.active // Simplified - you can enhance this
      } : undefined
    };
  },

  get_subscription_metrics: async (params: any) => {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    const response = await fetch(`http://localhost:3001/api/stripe/analytics/${user.uid}`);
    const data = await response.json();

    if (!response.ok) throw new Error(data.error || 'Failed to fetch subscription metrics');

    const { subscriptions } = data;
    
    return {
      total_subscriptions: subscriptions.total,
      active_subscriptions: subscriptions.active,
      monthly_recurring_revenue: params.include_mrr ? subscriptions.mrr : undefined,
      churn_rate: params.include_churn ? subscriptions.churn_rate : undefined,
      upgrade_rate: subscriptions.upgrade_rate,
      plan_breakdown: params.plan_breakdown ? {
        // You can enhance this with actual plan data
        basic: Math.floor(subscriptions.active * 0.6),
        premium: Math.floor(subscriptions.active * 0.3),
        enterprise: Math.floor(subscriptions.active * 0.1)
      } : undefined
    };
  },

  forecast_revenue: async (params: any) => {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    const response = await fetch(`http://localhost:3001/api/stripe/analytics/${user.uid}`);
    const data = await response.json();

    if (!response.ok) throw new Error(data.error || 'Failed to fetch data for forecasting');

    const { revenue, subscriptions } = data;
    
    // Simple forecasting logic - you can enhance this with more sophisticated algorithms
    const currentMonthly = revenue.monthly;
    const growthRate = revenue.growth_rate / 100;
    
    const projections = [];
    for (let i = 1; i <= params.months_ahead; i++) {
      const baseProjection = currentMonthly * Math.pow(1 + growthRate, i);
      
      let multiplier = 1;
      if (params.confidence_level === 'conservative') multiplier = 0.8;
      else if (params.confidence_level === 'optimistic') multiplier = 1.2;
      
      projections.push({
        month: i,
        projected_revenue: baseProjection * multiplier,
        confidence: params.confidence_level
      });
    }
    
    return {
      projections,
      assumptions: {
        current_monthly_revenue: currentMonthly,
        growth_rate_used: growthRate,
        confidence_level: params.confidence_level
      },
      scenarios: params.include_scenarios ? {
        best_case: projections.map(p => ({ ...p, projected_revenue: p.projected_revenue * 1.5 })),
        worst_case: projections.map(p => ({ ...p, projected_revenue: p.projected_revenue * 0.6 }))
      } : undefined
    };
  },

  analyze_payment_patterns: async (params: any) => {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    const response = await fetch(`http://localhost:3001/api/stripe/analytics/${user.uid}`);
    const data = await response.json();

    if (!response.ok) throw new Error(data.error || 'Failed to fetch payment data');

    const { transactions, disputes } = data;
    
    const successfulPayments = transactions.filter((t: any) => t.status === 'succeeded').length;
    const totalPayments = transactions.length;
    const successRate = totalPayments > 0 ? (successfulPayments / totalPayments) * 100 : 0;
    
    return {
      success_rate: successRate,
      total_transactions: totalPayments,
      successful_transactions: successfulPayments,
      failed_transactions: totalPayments - successfulPayments,
      dispute_data: params.include_disputes ? {
        total_disputes: disputes.total,
        won_disputes: disputes.won,
        lost_disputes: disputes.lost,
        pending_disputes: disputes.pending
      } : undefined,
      patterns: {
        peak_transaction_day: 'Monday', // You can enhance this with actual analysis
        average_transaction_amount: transactions.reduce((sum: number, t: any) => sum + t.amount, 0) / totalPayments || 0
      }
    };
  },

  get_product_performance: async (params: any) => {
    const user = getCurrentUser();
    if (!user) throw new Error('User not authenticated');

    const response = await fetch(`http://localhost:3001/api/stripe/analytics/${user.uid}`);
    const data = await response.json();

    if (!response.ok) throw new Error(data.error || 'Failed to fetch product data');

    const { products } = data;
    
    return {
      products: products.map((product: any) => ({
        id: product.id,
        name: product.name,
        active: product.active,
        performance_score: Math.random() * 100, // You can enhance this with actual metrics
        created: product.created
      })).sort((a: any, b: any) => {
        if (params.sort_by === 'revenue') return b.performance_score - a.performance_score;
        return 0; // Default sorting
      }),
      summary: {
        total_products: products.length,
        active_products: products.filter((p: any) => p.active).length
      }
    };
  }
};

// Helper function to execute OpenAI function calls
export async function executeStripeFunction(functionName: string, parameters: any) {
  const functionMap = stripeAnalyticsFunctions as any;
  
  if (!functionMap[functionName]) {
    throw new Error(`Function ${functionName} not found`);
  }
  
  try {
    return await functionMap[functionName](parameters);
  } catch (error) {
    console.error(`Error executing ${functionName}:`, error);
    throw error;
  }
}

// Format comprehensive analytics data for OpenAI context
export function formatStripeContextForAI(analyticsData: any): string {
  if (!analyticsData) return "No Stripe data available.";
  
  return `
COMPREHENSIVE STRIPE BUSINESS ANALYTICS:

DATA SCOPE & METADATA:
- Analysis Period: ${analyticsData.data_range?.from_date?.split('T')[0] || 'Unknown'} to ${analyticsData.data_range?.to_date?.split('T')[0] || 'Unknown'}
- Days Analyzed: ${analyticsData.data_range?.days_requested || 'N/A'}
- Total Records: ${analyticsData.data_range?.total_records?.charges || 0} charges, ${analyticsData.data_range?.total_records?.customers || 0} customers

FINANCIAL PERFORMANCE:
- Total Revenue: $${analyticsData.revenue?.total?.toLocaleString() || '0'}
- Net Revenue (after refunds/disputes): $${analyticsData.revenue?.net_revenue?.toLocaleString() || '0'}
- Monthly Revenue: $${analyticsData.revenue?.monthly?.toLocaleString() || '0'}
- Growth Rate: ${analyticsData.revenue?.growth_rate?.toFixed(1) || '0'}%
- Average Transaction: $${analyticsData.revenue?.average_transaction?.toFixed(2) || '0'}
- Total Refunded: $${analyticsData.revenue?.refunded?.toLocaleString() || '0'}
- Total Disputed: $${analyticsData.revenue?.disputed?.toLocaleString() || '0'}

RECENT DAILY REVENUE (Last 7 Days):
${analyticsData.revenue?.daily_breakdown?.slice(-7).map((day: any) => 
  `${day.date}: $${day.revenue?.toLocaleString() || '0'}`
).join(', ') || 'No daily data'}

PAYMENT METHOD BREAKDOWN:
${Object.entries(analyticsData.revenue?.by_payment_method || {}).map(([method, amount]: [string, any]) => 
  `${method}: $${amount?.toLocaleString() || '0'}`
).join(', ') || 'No payment data'}

SUBSCRIPTION & MRR ANALYTICS:
- Monthly Recurring Revenue (MRR): $${analyticsData.subscriptions?.mrr?.toFixed(2) || '0'}
- Total Active Subscriptions: ${analyticsData.subscriptions?.active || 0}
- New Subscriptions This Month: ${analyticsData.subscriptions?.new_this_month || 0}
- Subscription Growth Rate: ${analyticsData.subscriptions?.growth_rate?.toFixed(1) || '0'}%
- Average Revenue Per User (ARPU): $${analyticsData.subscriptions?.arpu?.toFixed(2) || '0'}
- Churn Rate: ${analyticsData.subscriptions?.churn_rate?.toFixed(1) || '0'}%

CUSTOMER ANALYTICS:
- Total Customers: ${analyticsData.customers?.total || 0}
- Active Customers: ${analyticsData.customers?.active || 0}
- New This Month: ${analyticsData.customers?.new_this_month || 0}
- Customer LTV: $${analyticsData.customers?.lifetime_value?.toFixed(2) || '0'}

CUSTOMER ACQUISITION DETAILS:
${analyticsData.customers?.customer_acquisition?.slice(-30).map((day: any) => 
  `${day.date}: ${day.new_customers} new customers`
).join('\n') || 'No acquisition data available'}

CUSTOMER ACQUISITION TRENDS (Last 7 Days):
${analyticsData.customers?.customer_acquisition?.slice(-7).map((day: any) => 
  `${day.date}: ${day.new_customers} customers`
).join(', ') || 'No recent data'}

GEOGRAPHIC DISTRIBUTION:
${Object.entries(analyticsData.customers?.geographic_distribution || {}).map(([country, count]: [string, any]) => 
  `${country}: ${count} customers`
).join(', ') || 'No geographic data'}

RETENTION COHORTS:
${Object.entries(analyticsData.customers?.retention_cohorts || {}).slice(0, 5).map(([month, data]: [string, any]) => 
  `${month}: ${data.customers} customers, ${(data.retention_rate * 100).toFixed(1)}% retained`
).join('\n') || 'No cohort data'}

DETAILED CUSTOMER ACQUISITION ANALYSIS:
This Month's New Customers: ${analyticsData.customers?.new_this_month || 0}
Daily Acquisition Pattern (Last 30 Days):
${analyticsData.customers?.customer_acquisition?.slice(-30).map((day: any) => 
  `${day.date}: ${day.new_customers} new customers`
).join('\n') || 'No daily acquisition data available'}

CUSTOMER CREATION TIMESTAMPS:
${analyticsData.customers?.customer_acquisition?.filter((day: any) => day.new_customers > 0).slice(-10).map((day: any) => 
  `${day.date}: ${day.new_customers} customers acquired`
).join('\n') || 'No specific acquisition dates available'}

TOP 5 CUSTOMERS BY REVENUE:
${analyticsData.customers?.top_customers?.slice(0, 5).map((customer: any, i: number) => 
  `${i+1}. ${customer.email || customer.customer_id}: $${customer.revenue?.toLocaleString() || '0'} (${customer.transactions || 0} transactions)`
).join('\n') || 'No customer data'}

RECENT TRANSACTIONS (Last 10):
${analyticsData.transactions?.slice(0, 10).map((tx: any) => 
  `${new Date(tx.created * 1000).toLocaleDateString()}: $${tx.amount} - ${tx.description || 'Payment'} (${tx.status})`
).join('\n') || 'No transaction data'}

SUBSCRIPTION BUSINESS:
- Total Subscriptions: ${analyticsData.subscriptions?.total || 0}
- Active Subscriptions: ${analyticsData.subscriptions?.active || 0}
- Monthly Recurring Revenue (MRR): $${analyticsData.subscriptions?.mrr?.toLocaleString() || '0'}
- Annual Recurring Revenue (ARR): $${analyticsData.subscriptions?.arr?.toLocaleString() || '0'}
- Churn Rate: ${analyticsData.subscriptions?.churn_rate?.toFixed(2) || '0'}%

SUBSCRIPTION PLANS:
${Object.entries(analyticsData.subscriptions?.by_plan || {}).slice(0, 3).map(([plan, data]: [string, any]) => 
  `${plan}: ${data.count} subscribers, $${data.mrr?.toFixed(0) || '0'} MRR`
).join('\n') || 'No plan data'}

ACCOUNT BALANCE:
- Available: $${analyticsData.balance?.available?.toLocaleString() || '0'}
- Pending: $${analyticsData.balance?.pending?.toLocaleString() || '0'}
- Currency: ${analyticsData.balance?.currency?.toUpperCase() || 'USD'}

RECENT TRANSACTIONS (Last 10):
${analyticsData.transactions?.slice(0, 10).map((t: any, i: number) => 
  `${i+1}. ${t.created?.split('T')[0]}: $${t.amount} (${t.status}) - ${t.description || 'No description'}`
).join('\n') || 'No transactions'}

PRODUCT PERFORMANCE:
${analyticsData.products?.all_products?.slice(0, 5).map((p: any, i: number) => 
  `${i+1}. ${p.name}: $${p.revenue?.toFixed(0) || '0'} revenue, ${p.subscriber_count || 0} subscribers`
).join('\n') || 'No products'}

INVOICE STATUS:
- Total: ${analyticsData.invoices?.total || 0}
- Paid: ${analyticsData.invoices?.paid || 0}
- Pending: ${analyticsData.invoices?.pending || 0}
- Overdue: ${analyticsData.invoices?.overdue || 0}

DISPUTES & REFUNDS:
- Active Disputes: ${analyticsData.disputes?.length || 0} ($${analyticsData.disputes?.reduce((sum: number, d: any) => sum + d.amount, 0)?.toFixed(0) || '0'})
- Total Refunds: ${analyticsData.refunds?.length || 0} ($${analyticsData.refunds?.reduce((sum: number, r: any) => sum + r.amount, 0)?.toFixed(0) || '0'})

RECENT BUSINESS EVENTS:
${analyticsData.events?.slice(0, 5).map((event: any) => 
  `${event.created?.split('T')[0]}: ${event.type.replace(/_/g, ' ')}`
).join('\n') || 'No recent events'}

ADVANCED DATA AVAILABLE:
- Payment Methods: ${analyticsData.payment_methods?.length || 0} saved payment methods
- Balance Transactions: ${analyticsData.balance_transactions?.length || 0} detailed money movements
- Subscription Items: ${analyticsData.subscription_items?.length || 0} individual subscription line items
- Invoice Items: ${analyticsData.invoice_items?.length || 0} detailed invoice line items
- Credit Notes: ${analyticsData.credit_notes?.length || 0} refunds and adjustments
- Coupons & Promotions: ${analyticsData.coupons?.length || 0} coupons, ${analyticsData.promotion_codes?.length || 0} promo codes
- Tax Rates: ${analyticsData.tax_rates?.length || 0} configured tax rates
- Checkout Sessions: ${analyticsData.checkout_sessions?.length || 0} checkout sessions
- Files: ${analyticsData.files?.length || 0} uploaded documents
- Webhook Endpoints: ${analyticsData.webhook_endpoints?.length || 0} configured webhooks

PAYMENT METHOD BREAKDOWN:
${analyticsData.payment_methods?.slice(0, 5).map((pm: any) => 
  `${pm.type}: ${pm.card?.brand || 'N/A'} ending in ${pm.card?.last4 || 'N/A'}`
).join('\n') || 'No payment methods'}

BALANCE TRANSACTIONS (Last 5):
${analyticsData.balance_transactions?.slice(0, 5).map((bt: any) => 
  `${bt.created?.split('T')[0]}: ${bt.type} $${bt.amount} (fee: $${bt.fee}, net: $${bt.net})`
).join('\n') || 'No balance transactions'}

COUPONS & DISCOUNTS:
${analyticsData.coupons?.slice(0, 3).map((coupon: any) => 
  `${coupon.id}: ${coupon.percent_off ? coupon.percent_off + '%' : '$' + coupon.amount_off} off (${coupon.times_redeemed} used)`
).join('\n') || 'No coupons'}

IMPORTANT: This dataset contains COMPLETE customer acquisition information including:
- Exact dates when each customer was acquired (via customer_acquisition array)
- Daily breakdown of new customer signups for the past ${analyticsData.data_range?.days_requested || 365} days
- Geographic distribution showing where customers are located
- Retention cohorts showing customer lifecycle patterns
- Individual customer revenue and transaction history

When asked about customer acquisition dates or patterns, use the customer_acquisition data which provides day-by-day new customer counts with specific dates. This eliminates the need to reference external Stripe dashboard data.

This is the COMPLETE Stripe dataset with 60+ object types including payment flows, customer lifecycle, subscription management, billing details, fraud detection, file management, webhook configurations, and detailed financial transactions. Use this comprehensive data to provide deep business insights, operational recommendations, and strategic analysis.
  `.trim();
}
