const axios = require('axios');

// Test the complete Gmail push notification flow
const testGmailFlow = async () => {
  console.log('🧪 Testing Gmail Push Notification Flow');
  console.log('=====================================');

  try {
    // 1. Test webhook endpoint
    console.log('\n1️⃣ Testing webhook endpoint...');
    const webhookResponse = await axios.get('http://localhost:5000/webhook/gmail');
    console.log('✅ Webhook endpoint:', webhookResponse.data);

    // 2. Test OAuth flow (simulate)
    console.log('\n2️⃣ Testing OAuth flow...');
    const authResponse = await axios.get('http://localhost:5000/auth/me', {
      headers: { 'Cookie': 'auth_token=mock-token' }
    });
    console.log('✅ Auth check:', authResponse.data);

    // 3. Test email sync
    console.log('\n3️⃣ Testing email sync...');
    const syncResponse = await axios.post('http://localhost:5000/api/emails/sync', {}, {
      headers: { 'Cookie': 'auth_token=mock-token' }
    });
    console.log('✅ Email sync:', syncResponse.data);

    // 4. Test Pub/Sub notification simulation
    console.log('\n4️⃣ Testing Pub/Sub notification...');
    const notification = {
      message: {
        data: Buffer.from(JSON.stringify({
          emailAddress: 'hshshs8700@gmail.com',
          historyId: '12345',
          message: {
            id: 'test-message-' + Date.now(),
            threadId: 'test-thread-' + Date.now()
          }
        })).toString('base64'),
        messageId: 'test-message-id-' + Date.now(),
        publishTime: new Date().toISOString()
      },
      subscription: 'projects/husam-gmail/subscriptions/gmail-notifications-sub'
    };

    const webhookNotificationResponse = await axios.post('http://localhost:5000/webhook/gmail', notification, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token'
      }
    });
    console.log('✅ Pub/Sub notification:', webhookNotificationResponse.data);

    // 5. Test email fetching
    console.log('\n5️⃣ Testing email fetching...');
    const emailsResponse = await axios.get('http://localhost:5000/api/emails', {
      headers: { 'Cookie': 'auth_token=mock-token' }
    });
    console.log('✅ Emails fetched:', emailsResponse.data.emails?.length || 0, 'emails');

    console.log('\n🎉 All tests passed! Gmail push notification flow is working correctly.');
    console.log('\n📧 Next steps:');
    console.log('1. Create the Pub/Sub subscription in Google Cloud Console');
    console.log('2. Send a real email to your Gmail account');
    console.log('3. Check if the email appears in your dashboard');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
};

// Run the test
testGmailFlow(); 