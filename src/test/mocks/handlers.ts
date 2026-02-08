import { http, HttpResponse } from 'msw'

// Supabase API handlers
const supabaseHandlers = [
  // Auth endpoints
  http.post('*/auth/v1/token*', () => {
    return HttpResponse.json({
      access_token: 'mock-access-token',
      token_type: 'bearer',
      expires_in: 3600,
      refresh_token: 'mock-refresh-token',
      user: {
        id: 'mock-user-id',
        email: 'test@example.com',
        user_metadata: {
          full_name: 'Test User'
        }
      }
    })
  }),

  http.get('*/auth/v1/user', () => {
    return HttpResponse.json({
      id: 'mock-user-id',
      email: 'test@example.com',
      user_metadata: {
        full_name: 'Test User'
      }
    })
  }),

  // Database endpoints
  http.get('*/rest/v1/profiles*', () => {
    return HttpResponse.json([
      {
        id: 'mock-user-id',
        full_name: 'Test User',
        website: 'https://example.com',
        created_at: new Date().toISOString()
      }
    ])
  }),

  http.get('*/rest/v1/clients*', () => {
    return HttpResponse.json([
      {
        id: 'mock-client-id',
        name: 'Test Client',
        email: 'client@example.com',
        created_at: new Date().toISOString()
      }
    ])
  }),

  http.get('*/rest/v1/projects*', () => {
    return HttpResponse.json([
      {
        id: 'mock-project-id',
        title: 'Test Project',
        description: 'A test project',
        status: 'active',
        created_at: new Date().toISOString()
      }
    ])
  }),

  // RPC endpoints
  http.post('*/rest/v1/rpc/get_my_profile_status', () => {
    return HttpResponse.json([
      {
        user_type: 'owner',
        subscription_status: 'active'
      }
    ])
  })
]

// Stripe API handlers
const stripeHandlers = [
  http.post('https://api.stripe.com/v1/customers', () => {
    return HttpResponse.json({
      id: 'cus_mock_customer',
      email: 'test@example.com',
      created: Math.floor(Date.now() / 1000)
    })
  }),

  http.post('https://api.stripe.com/v1/payment_intents', () => {
    return HttpResponse.json({
      id: 'pi_mock_payment_intent',
      client_secret: 'pi_mock_payment_intent_secret',
      status: 'requires_payment_method'
    })
  }),

  http.post('https://api.stripe.com/v1/checkout/sessions', () => {
    return HttpResponse.json({
      id: 'cs_mock_checkout_session',
      url: 'https://checkout.stripe.com/mock-session'
    })
  })
]

// Google API handlers
const googleHandlers = [
  http.get('https://www.googleapis.com/calendar/v3/calendars*', () => {
    return HttpResponse.json({
      items: [
        {
          id: 'mock-calendar-id',
          summary: 'Test Calendar',
          description: 'A test calendar'
        }
      ]
    })
  }),

  http.post('https://www.googleapis.com/calendar/v3/calendars/*/events', () => {
    return HttpResponse.json({
      id: 'mock-event-id',
      summary: 'Test Event',
      start: { dateTime: new Date().toISOString() },
      end: { dateTime: new Date(Date.now() + 3600000).toISOString() }
    })
  })
]

// Vercel API handlers
const vercelHandlers = [
  http.post('https://api.vercel.com/v1/deployments', () => {
    return HttpResponse.json({
      id: 'mock-deployment-id',
      url: 'https://mock-deployment.vercel.app',
      state: 'READY'
    })
  })
]

// Email service handlers
const emailHandlers = [
  http.post('*/send-email', () => {
    return HttpResponse.json({
      success: true,
      messageId: 'mock-message-id'
    })
  })
]

// Error handlers for testing error scenarios
const errorHandlers = [
  http.get('*/test/error/500', () => {
    return new HttpResponse(null, { status: 500 })
  }),

  http.get('*/test/error/404', () => {
    return new HttpResponse(null, { status: 404 })
  }),

  http.get('*/test/error/401', () => {
    return new HttpResponse(null, { status: 401 })
  }),

  http.get('*/test/network-error', () => {
    return HttpResponse.error()
  })
]

// Combine all handlers
export const handlers = [
  ...supabaseHandlers,
  ...stripeHandlers,
  ...googleHandlers,
  ...vercelHandlers,
  ...emailHandlers,
  ...errorHandlers
] 