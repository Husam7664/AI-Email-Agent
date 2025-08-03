const axios = require('axios');

// Simulate a Google Cloud Pub/Sub notification
const simulateGmailNotification = async () => {
  try {
    const notification = {
      message: {
        data: Buffer.from(JSON.stringify({
          emailAddress: 'hshshs8700@gmail.com',
          historyId: '12345',
          message: {
            id: 'test-message-id',
            threadId: 'test-thread-id'
          }
        })).toString('base64'),
        messageId: 'test-message-id',
        publishTime: new Date().toISOString()
      },
      subscription: 'projects/your-project/subscriptions/gmail-notifications-sub'
    };

    console.log('Sending test notification...');
    
    const response = await axios.post('http://localhost:5000/webhook/gmail', notification, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer test-token'
      }
    });

    console.log('Response:', response.data);
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
};

// Test the webhook endpoint
simulateGmailNotification(); 