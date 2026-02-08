import OpenAI from 'openai';
import { stripeFunctions, executeStripeFunction, formatStripeContextForAI } from './openai-stripe';

// Initialize OpenAI only if API key is available
let openai: OpenAI | null = null;

if (import.meta.env.VITE_OPENAI_API_KEY) {
  openai = new OpenAI({
    apiKey: import.meta.env.VITE_OPENAI_API_KEY,
    dangerouslyAllowBrowser: true // Only for development - in production, use a backend
  });
}

export interface ChatMessage {
  id: string;
  content: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  functionCall?: any;
  functionResult?: any;
  images?: string[];
}

export async function generateAIResponse(
  messages: ChatMessage[],
  stripeAnalytics?: any,
  userId?: string
): Promise<string> {
  try {
    // Check if OpenAI is configured
    if (!openai || !import.meta.env.VITE_OPENAI_API_KEY) {
      return "I'm not fully configured yet. Please add your OpenAI API key to the environment variables to enable AI responses.";
    }

    // Prepare conversation history
    const conversationHistory = messages.slice(-10).map(msg => ({
      role: msg.sender === 'user' ? 'user' as const : 'assistant' as const,
      content: msg.content
    }));

    // Get the latest user message
    const latestMessage = messages[messages.length - 1];
    // For AI metrics SaaS, treat all queries as Stripe-related
    const isStripeQuery = true;
    
    console.log('🔍 [OPENAI] User message:', latestMessage.content);
    console.log('🔍 [OPENAI] Is Stripe query:', isStripeQuery);
    console.log('🔍 [OPENAI] Has analytics data:', !!stripeAnalytics);

    // Prepare system message
    let systemMessage = `You are ChatMRR, a specialized AI assistant for Stripe analytics and business intelligence. Your primary purpose is to help users understand and analyze their Stripe business data.

Core Mission:
- Analyze Stripe metrics (revenue, MRR, churn, growth, etc.)
- Provide actionable business insights from payment data
- Help users understand their customer behavior and trends
- Offer strategic advice based on their actual business performance

Key Capabilities:
- Revenue analysis and forecasting
- Customer lifecycle and retention insights  
- Subscription metrics (MRR, churn rate, LTV)
- Payment trends and seasonality analysis
- Growth recommendations based on data
- Comparative analysis (month-over-month, year-over-year)

Guidelines:
- Always focus on Stripe data and business metrics
- Provide specific, data-driven insights when possible
- If Stripe data isn't available, guide users to connect their account
- Format financial numbers clearly (e.g., $1,234.56, 15.2% growth)
- Be conversational but professional
- Offer actionable next steps based on the data`;

    // Add Stripe context if available and query is Stripe-related
    if (stripeAnalytics && isStripeQuery) {
      const stripeContext = formatStripeContextForAI(stripeAnalytics);
      console.log('🔍 [OPENAI] Adding Stripe context to system message');
      console.log('🔍 [OPENAI] MRR in analytics:', stripeAnalytics?.subscriptions?.mrr);
      console.log('🔍 [OPENAI] Formatted context preview:', stripeContext.substring(0, 200) + '...');
      systemMessage += `\n\nCURRENT STRIPE DATA:\n${stripeContext}`;
    } else {
      console.log('🔍 [OPENAI] No Stripe context added. Analytics:', !!stripeAnalytics, 'IsStripeQuery:', isStripeQuery);
    }

    // Disable function calling when we already have analytics data to avoid API conflicts
    // The analytics data is already included in the system message above
    const functions = undefined; // Disabled to use analytics data directly

    // Make OpenAI API call
    const completion = await openai.chat.completions.create({
      model: 'gpt-4',
      messages: [
        { role: 'system', content: systemMessage },
        ...conversationHistory
      ],
      functions: functions,
      function_call: functions ? 'auto' : undefined,
      temperature: 0.7,
      max_tokens: 1000,
    });

    const response = completion.choices[0]?.message;

    // Handle function calling
    if (response?.function_call && userId) {
      try {
        const functionName = response.function_call.name;
        const functionArgs = JSON.parse(response.function_call.arguments || '{}');
        
        console.log('🔧 [AI] Calling function:', functionName, functionArgs);
        
        // Execute the Stripe function
        const functionResult = await executeStripeFunction(functionName, functionArgs);
        
        // Generate a follow-up response with the function result
        const followUpCompletion = await openai.chat.completions.create({
          model: 'gpt-4',
          messages: [
            { role: 'system', content: systemMessage },
            ...conversationHistory,
            {
              role: 'assistant',
              content: null,
              function_call: response.function_call
            },
            {
              role: 'function',
              name: functionName,
              content: JSON.stringify(functionResult)
            }
          ],
          temperature: 0.7,
          max_tokens: 1000,
        });

        return followUpCompletion.choices[0]?.message?.content || 'I analyzed your data but had trouble generating a response.';
        
      } catch (functionError) {
        console.error('Function execution error:', functionError);
        return `I tried to analyze your Stripe data but encountered an issue: ${functionError.message}. Please make sure your Stripe connection is working properly.`;
      }
    }

    // Return regular response
    return response?.content || 'I apologize, but I had trouble generating a response. Please try again.';

  } catch (error: any) {
    console.error('OpenAI API error:', error);
    
    if (error.code === 'invalid_api_key') {
      return "It looks like the OpenAI API key is invalid. Please check your configuration.";
    } else if (error.code === 'insufficient_quota') {
      return "I've reached my usage limit. Please check your OpenAI account quota.";
    } else if (error.message?.includes('network')) {
      return "I'm having trouble connecting to my AI service. Please check your internet connection and try again.";
    }
    
    return `I encountered an error: ${error.message}. Please try again or contact support if the issue persists.`;
  }
}

// Helper function to check if OpenAI is configured
export function isOpenAIConfigured(): boolean {
  return !!import.meta.env.VITE_OPENAI_API_KEY;
}

// Mock response for when OpenAI is not configured
export function getMockAIResponse(message: string): string {
  const lowerMessage = message.toLowerCase();
  
  // Stripe/business related responses
  if (lowerMessage.includes('revenue') || lowerMessage.includes('sales') || lowerMessage.includes('money')) {
    return "I'd love to help analyze your revenue data! Once you connect your OpenAI API key, I can provide detailed insights about your Stripe revenue, growth trends, and forecasts.";
  }
  
  if (lowerMessage.includes('customer') || lowerMessage.includes('client')) {
    return "Customer analytics are one of my specialties! With OpenAI configured, I can analyze your customer acquisition, retention rates, lifetime value, and segment performance.";
  }
  
  if (lowerMessage.includes('forecast') || lowerMessage.includes('predict') || lowerMessage.includes('future')) {
    return "I can help with business forecasting! Once OpenAI is set up, I'll be able to analyze your historical data and provide revenue projections, growth predictions, and scenario planning.";
  }
  
  if (lowerMessage.includes('stripe') || lowerMessage.includes('payment')) {
    return "I'm designed to work with your Stripe data! Connect your OpenAI API key and I can analyze payments, subscriptions, disputes, and provide comprehensive business insights.";
  }
  
  // General responses
  const generalResponses = [
    "Hello! I'm ChatMRR, your AI business assistant. I'm currently running in demo mode. Add your OpenAI API key to unlock full AI capabilities!",
    "That's an interesting question! I'm designed to help with business analytics and Stripe data analysis. Configure OpenAI to enable my full potential.",
    "I understand what you're asking! Once you add your OpenAI API key to the environment variables, I'll be able to provide detailed, intelligent responses.",
    "Great question! I'm ready to help analyze your business data and provide insights. Just add your OpenAI API key to get started with full AI responses.",
  ];
  
  return generalResponses[Math.floor(Math.random() * generalResponses.length)];
}
