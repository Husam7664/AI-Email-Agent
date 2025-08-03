const axios = require('axios');

// Test individual components
const testComponents = async () => {
  console.log('🧪 Testing Gmail Components');
  console.log('===========================');

  try {
    // 1. Test webhook endpoint
    console.log('\n1️⃣ Testing webhook endpoint...');
    const webhookResponse = await axios.get('http://localhost:5000/webhook/gmail');
    console.log('✅ Webhook endpoint:', webhookResponse.data.message);

    // 2. Test health endpoint
    console.log('\n2️⃣ Testing health endpoint...');
    const healthResponse = await axios.get('http://localhost:5000/health');
    console.log('✅ Health check:', healthResponse.data.status);

    // 3. Test Pub/Sub notification simulation
    console.log('\n3️⃣ Testing Pub/Sub notification...');
    const notification = {
      message: {
        data: Buffer.from(JSON.stringify({
          emailAddress: 'hshshs8700@gmail.com',
          historyId: '12345'
        })).toString('base64'),
        messageId: 'test-' + Date.now(),
        publishTime: new Date().toISOString()
      }
    };

    const webhookNotificationResponse = await axios.post('http://localhost:5000/webhook/gmail', notification, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token'
      }
    });
    console.log('✅ Pub/Sub notification processed:', webhookNotificationResponse.data.message);

    console.log('\n🎉 Core components are working!');
    console.log('\n📧 To test with real Gmail:');
    console.log('1. Go to Google Cloud Console → Pub/Sub → Subscriptions');
    console.log('2. Create subscription with endpoint: http://localhost:5000/webhook/gmail');
    console.log('3. Send an email to your Gmail account');
    console.log('4. Check if the webhook receives the notification');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
};

// Run the test
testComponents(); 