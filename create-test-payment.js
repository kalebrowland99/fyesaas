#!/usr/bin/env node

/**
 * Test Payment Creator for Stripe Connect
 * 
 * This script helps you create test payments to debug your revenue tracking.
 * Run with: node create-test-payment.js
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
  console.log('🔍 Stripe Test Payment Creator\n');
  
  console.log('This script will help you create test payments to debug your revenue tracking.\n');
  
  console.log('📋 Steps to create a test payment:');
  console.log('1. Go to your Stripe Dashboard (https://dashboard.stripe.com)');
  console.log('2. Make sure you\'re in TEST mode (toggle in top-left)');
  console.log('3. Go to "Payments" → "Create payment"');
  console.log('4. Use test card: 4242 4242 4242 4242');
  console.log('5. Any future date for expiry, any CVC\n');
  
  console.log('🔧 Debug steps after payment:');
  console.log('1. Open localhost:3002/chat');
  console.log('2. Click the red "🔍 Debug Payments" button');
  console.log('3. Click "🔄 Refresh" to fetch latest data');
  console.log('4. Check if your test payment appears\n');
  
  console.log('❓ Common issues:');
  console.log('• Test/Live mode mismatch - ensure both Stripe dashboard and your app are in TEST mode');
  console.log('• Wrong account - payments might be going to your main account instead of connected account');
  console.log('• Missing webhooks - payments succeed but your app doesn\'t get notified\n');
  
  const openDashboard = await askQuestion('Open Stripe Dashboard? (y/n): ');
  
  if (openDashboard.toLowerCase() === 'y') {
    const { exec } = require('child_process');
    exec('open https://dashboard.stripe.com/test/payments/create');
    console.log('✅ Opening Stripe Dashboard...');
  }
  
  console.log('\n🚀 After creating a test payment, use the debug tool in your chat interface!');
  
  rl.close();
}

main().catch(console.error);
