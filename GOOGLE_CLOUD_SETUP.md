# Google Cloud Pub/Sub Setup for Gmail Push Notifications

This guide will help you set up Google Cloud Pub/Sub to receive real-time Gmail push notifications.

## Prerequisites

1. Google Cloud Project with billing enabled
2. Gmail API enabled
3. Pub/Sub API enabled
4. Service account with appropriate permissions

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable billing for the project

## Step 2: Enable Required APIs

```bash
# Enable Gmail API
gcloud services enable gmail.googleapis.com

# Enable Pub/Sub API
gcloud services enable pubsub.googleapis.com
```

## Step 3: Create a Pub/Sub Topic

```bash
# Create a topic for Gmail notifications
gcloud pubsub topics create gmail-notifications

# Verify the topic was created
gcloud pubsub topics list
```

## Step 4: Create a Service Account

```bash
# Create a service account
gcloud iam service-accounts create gmail-webhook \
    --display-name="Gmail Webhook Service Account"

# Get the service account email
gcloud iam service-accounts list --filter="displayName:Gmail Webhook"
```

## Step 5: Grant Permissions

```bash
# Grant Pub/Sub Publisher role to the service account
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
    --member="serviceAccount:gmail-webhook@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/pubsub.publisher"

# Grant Pub/Sub Subscriber role to the service account
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
    --member="serviceAccount:gmail-webhook@YOUR_PROJECT_ID.iam.gserviceaccount.com" \
    --role="roles/pubsub.subscriber"
```

## Step 6: Create a Pub/Sub Subscription

```bash
# Create a subscription for the topic
gcloud pubsub subscriptions create gmail-notifications-sub \
    --topic=gmail-notifications \
    --push-endpoint=https://your-domain.com/webhook/gmail \
    --push-auth-service-account=gmail-webhook@YOUR_PROJECT_ID.iam.gserviceaccount.com
```

## Step 7: Update Environment Variables

Add these to your `backend/.env` file:

```env
# Google Cloud Pub/Sub Configuration
GOOGLE_PUBSUB_TOPIC=projects/YOUR_PROJECT_ID/topics/gmail-notifications
GOOGLE_CLOUD_PROJECT_ID=YOUR_PROJECT_ID
GOOGLE_SERVICE_ACCOUNT_EMAIL=gmail-webhook@YOUR_PROJECT_ID.iam.gserviceaccount.com
```

## Step 8: Deploy Your Application

Make sure your application is accessible via HTTPS at:
```
https://your-domain.com/webhook/gmail
```

## Step 9: Test the Setup

1. Send a test email to your Gmail account
2. Check the webhook logs in your application
3. Verify the email appears in your dashboard

## Troubleshooting

### Common Issues

1. **Webhook not receiving notifications**
   - Verify the push endpoint URL is accessible
   - Check that HTTPS is properly configured
   - Ensure the service account has proper permissions

2. **Authentication errors**
   - Verify the service account email is correct
   - Check that the service account has the required roles
   - Ensure the subscription is configured with the correct service account

3. **Gmail watch not working**
   - Verify the topic name is correct
   - Check that the Gmail API is enabled
   - Ensure the user has granted the necessary permissions

### Debug Commands

```bash
# Check if the topic exists
gcloud pubsub topics list

# Check if the subscription exists
gcloud pubsub subscriptions list

# View subscription details
gcloud pubsub subscriptions describe gmail-notifications-sub

# Test publishing a message
gcloud pubsub topics publish gmail-notifications --message="test"
```

## Security Considerations

1. **HTTPS Required**: Google Cloud Pub/Sub requires HTTPS for push endpoints
2. **Authentication**: Use service accounts for secure authentication
3. **Rate Limiting**: Implement rate limiting to prevent abuse
4. **Input Validation**: Validate all incoming webhook data

## Monitoring

Set up monitoring for:
- Webhook endpoint availability
- Message processing success/failure rates
- Gmail API quota usage
- Service account authentication

## Cost Considerations

- Pub/Sub pricing: $0.40 per million messages
- Gmail API: Free tier includes 1 billion queries per day
- Network egress: Standard Google Cloud pricing

## Next Steps

1. Set up monitoring and alerting
2. Implement error handling and retry logic
3. Add logging for debugging
4. Consider implementing message deduplication
5. Set up automated testing for the webhook endpoint 