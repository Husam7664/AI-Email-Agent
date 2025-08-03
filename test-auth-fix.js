const axios = require('axios');

// Test the authentication fix
const testAuthFix = async () => {
  console.log('🧪 Testing Authentication Fix');
  console.log('============================');

  try {
    // 1. Test backend health
    console.log('\n1️⃣ Backend Health Check...');
    const healthResponse = await axios.get('http://localhost:5000/health');
    console.log('✅ Backend:', healthResponse.data.status);

    // 2. Test OAuth endpoint
    console.log('\n2️⃣ OAuth Endpoint Check...');
    const oauthResponse = await axios.get('http://localhost:5000/auth/google');
    console.log('✅ OAuth redirect URL generated');

    // 3. Test webhook endpoint
    console.log('\n3️⃣ Webhook Endpoint...');
    const webhookResponse = await axios.get('http://localhost:5000/webhook/gmail');
    console.log('✅ Webhook:', webhookResponse.data.message);

    console.log('\n🎉 Authentication endpoints are working!');
    console.log('\n📋 To test real data:');
    console.log('1. Open browser: http://localhost:3000');
    console.log('2. Click "Sign in with Gmail"');
    console.log('3. Complete OAuth authorization');
    console.log('4. Check if you see real emails in dashboard');
    console.log('5. Test "Sync Emails" button');
    console.log('6. Test "Send Email" form');

    console.log('\n🔧 If authentication still fails:');
    console.log('- Check Google Cloud Console OAuth settings');
    console.log('- Verify redirect URI is correct');
    console.log('- Check if your email is added as test user');
    console.log('- Look at backend console logs for errors');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 Troubleshooting:');
      console.log('1. Make sure backend is running: npm run dev (in backend/)');
      console.log('2. Make sure frontend is running: npm run dev (in frontend/)');
    }
  }
};

// Run the test
testAuthFix(); 