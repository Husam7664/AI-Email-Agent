const axios = require('axios');

// Test real data functionality
const testRealData = async () => {
  console.log('🧪 Testing Real Data Functionality');
  console.log('==================================');

  try {
    // 1. Test health endpoint
    console.log('\n1️⃣ Testing health endpoint...');
    const healthResponse = await axios.get('http://localhost:5000/health');
    console.log('✅ Backend health:', healthResponse.data.status);

    // 2. Test emails endpoint (with mock user)
    console.log('\n2️⃣ Testing emails endpoint...');
    const emailsResponse = await axios.get('http://localhost:5000/api/emails', {
      headers: {
        'Cookie': 'auth_token=mock-token'
      }
    });
    console.log('✅ Emails fetched:', emailsResponse.data.emails?.length || 0, 'emails');
    
    if (emailsResponse.data.emails && emailsResponse.data.emails.length > 0) {
      console.log('📧 Sample email:', {
        subject: emailsResponse.data.emails[0].subject,
        from: emailsResponse.data.emails[0].from,
        receivedAt: emailsResponse.data.emails[0].receivedAt
      });
    }

    // 3. Test stats endpoint
    console.log('\n3️⃣ Testing stats endpoint...');
    const statsResponse = await axios.get('http://localhost:5000/api/stats', {
      headers: {
        'Cookie': 'auth_token=mock-token'
      }
    });
    console.log('✅ Stats fetched:', statsResponse.data);

    // 4. Test sync endpoint
    console.log('\n4️⃣ Testing sync endpoint...');
    const syncResponse = await axios.post('http://localhost:5000/api/emails/sync', {}, {
      headers: {
        'Cookie': 'auth_token=mock-token'
      }
    });
    console.log('✅ Sync completed:', syncResponse.data.newEmailsCount, 'new emails');

    console.log('\n🎉 Real data functionality is working!');
    console.log('\n📧 Next steps:');
    console.log('1. Open http://localhost:3000 in your browser');
    console.log('2. Login with Gmail OAuth');
    console.log('3. Check the dashboard for real emails');
    console.log('4. Test the "Sync Emails" button');
    console.log('5. Test the "Send Email" form');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
};

// Run the test
testRealData(); 