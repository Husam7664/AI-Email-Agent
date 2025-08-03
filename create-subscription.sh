#!/bin/bash

echo "🔧 Creating Pub/Sub Subscription"
echo "================================"

# Configuration
PROJECT_ID="husam-gmail"
TOPIC_NAME="gmail-notifications"
SUBSCRIPTION_NAME="gmail-notifications-sub"
SERVICE_ACCOUNT="gmail-webhook@husam-gmail.iam.gserviceaccount.com"

# For local development (change this for production)
WEBHOOK_URL="http://localhost:5000/webhook/gmail"

echo "📧 Creating subscription..."
echo "Project: $PROJECT_ID"
echo "Topic: $TOPIC_NAME"
echo "Subscription: $SUBSCRIPTION_NAME"
echo "Webhook URL: $WEBHOOK_URL"
echo "Service Account: $SERVICE_ACCOUNT"
echo ""

# Create the subscription
gcloud pubsub subscriptions create $SUBSCRIPTION_NAME \
    --topic=$TOPIC_NAME \
    --push-endpoint=$WEBHOOK_URL \
    --push-auth-service-account=$SERVICE_ACCOUNT \
    --ack-deadline=10 \
    --project=$PROJECT_ID

echo ""
echo "✅ Subscription created successfully!"
echo ""
echo "📋 To verify, run:"
echo "gcloud pubsub subscriptions describe $SUBSCRIPTION_NAME --project=$PROJECT_ID"
echo ""
echo "🌐 For production, update the webhook URL to your HTTPS domain" 