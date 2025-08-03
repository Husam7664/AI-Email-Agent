const axios = require('axios');

// Test frontend integration with real data
const testFrontendIntegration = async () => {
  console.log('🧪 Testing Frontend Integration');
  console.log('===============================');

  try {
    // 1. Test backend health
    console.log('\n1️⃣ Backend Health Check...');
    const healthResponse = await axios.get('http://localhost:5000/health');
    console.log('✅ Backend:', healthResponse.data.status);

    // 2. Test frontend accessibility
    console.log('\n2️⃣ Frontend Accessibility...');
    const frontendResponse = await axios.get('http://localhost:3000');
    console.log('✅ Frontend:', 'Loading successfully');

    // 3. Test webhook endpoint
    console.log('\n3️⃣ Webhook Endpoint...');
    const webhookResponse = await axios.get('http://localhost:5000/webhook/gmail');
    console.log('✅ Webhook:', webhookResponse.data.message);

    console.log('\n🎉 All endpoints are working!');
    console.log('\n📋 Manual Testing Steps:');
    console.log('1. Open browser: http://localhost:3000');
    console.log('2. Click "Sign in with Gmail"');
    console.log('3. Complete OAuth flow');
    console.log('4. Check dashboard for real emails');
    console.log('5. Test "Sync Emails" button');
    console.log('6. Test "Send Email" form');
    console.log('7. Test "AI Agent" functionality');

    console.log('\n🔧 If you see issues:');
    console.log('- Check browser console for errors');
    console.log('- Verify Google OAuth is configured');
    console.log('- Ensure Gmail API is enabled');
    console.log('- Check backend logs for errors');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('\n🔧 Troubleshooting:');
      console.log('1. Make sure backend is running: npm run dev (in backend/)');
      console.log('2. Make sure frontend is running: npm run dev (in frontend/)');
      console.log('3. Check if ports 3000 and 5000 are available');
    }
  }
};

// Run the test
testFrontendIntegration(); 