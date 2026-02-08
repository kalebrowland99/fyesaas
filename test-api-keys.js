#!/usr/bin/env node

/**
 * Test Script for Stripe API Keys Feature
 * 
 * This script helps you test the new API key functionality.
 * Run with: node test-api-keys.js
 */

const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function main() {
  console.log('🔑 Stripe API Keys Feature Test\n');
  
  console.log('✅ **New Feature: API Key Integration**');
  console.log('Instead of OAuth, users can now directly enter their Stripe API keys!\n');
  
  console.log('🎯 **Benefits of API Keys vs OAuth:**');
  console.log('✅ Simpler setup - no OAuth flow needed');
  console.log('✅ Direct access to user\'s Stripe data');
  console.log('✅ Works with both test and live keys');
  console.log('✅ No need for Stripe Connect app approval');
  console.log('✅ Users keep full control of their keys\n');
  
  console.log('🧪 **How to Test:**');
  console.log('1. Open localhost:3002/chat');
  console.log('2. Click the blue "🔑 API Keys" button');
  console.log('3. Enter your Stripe API keys:');
  console.log('   - Publishable Key: pk_test_... (from Stripe Dashboard)');
  console.log('   - Secret Key: sk_test_... (from Stripe Dashboard)');
  console.log('4. Click "Connect Stripe Account"');
  console.log('5. Ask your AI questions like "What\'s my revenue?"');
  console.log('6. The AI will now use YOUR actual Stripe data!\n');
  
  console.log('🔍 **Where to Get Your API Keys:**');
  console.log('1. Go to https://dashboard.stripe.com/apikeys');
  console.log('2. Make sure you\'re in the right mode (Test/Live)');
  console.log('3. Copy "Publishable key" and "Secret key"');
  console.log('4. Use test keys for testing, live keys for production\n');
  
  console.log('💡 **Test Data Setup:**');
  console.log('If you don\'t have test data in your Stripe account:');
  console.log('1. Go to https://dashboard.stripe.com/test/payments');
  console.log('2. Create some test payments');
  console.log('3. Use test card: 4242 4242 4242 4242');
  console.log('4. Any future date for expiry, any CVC\n');
  
  console.log('🚀 **Available Endpoints:**');
  console.log('- POST /api/stripe/validate-keys - Validate API keys');
  console.log('- POST /api/stripe/api-keys - Store API keys');
  console.log('- GET /api/stripe/api-keys/:userId - Get stored keys');
  console.log('- GET /api/stripe/analytics-apikey/:userId - Get analytics');
  console.log('- GET /api/stripe/test-connection/:userId - Test connection\n');
  
  const openDashboard = await askQuestion('Open Stripe Dashboard to get API keys? (y/n): ');
  
  if (openDashboard.toLowerCase() === 'y') {
    const { exec } = require('child_process');
    exec('open https://dashboard.stripe.com/apikeys');
    console.log('✅ Opening Stripe Dashboard...');
  }
  
  const openChat = await askQuestion('Open chat interface to test? (y/n): ');
  
  if (openChat.toLowerCase() === 'y') {
    const { exec } = require('child_process');
    exec('open http://localhost:3002/chat');
    console.log('✅ Opening chat interface...');
  }
  
  console.log('\n🎉 **Your AI Metrics SaaS is Ready!**');
  console.log('Users can now connect their Stripe accounts with API keys and get real-time analytics!');
  
  rl.close();
}

main().catch(console.error);
