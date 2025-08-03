#!/bin/bash

echo "🔧 Google Cloud Pub/Sub Setup Helper"
echo "====================================="

# Get project ID
echo "Your Google Cloud Project ID: husam-gmail"

# Create the topic
echo "📧 Creating Pub/Sub topic..."
gcloud pubsub topics create gmail-notifications --project=husam-gmail

# Create service account
echo "👤 Creating service account..."
gcloud iam service-accounts create gmail-webhook \
    --display-name="Gmail Webhook Service Account" \
    --project=husam-gmail

# Get service account email
SERVICE_ACCOUNT_EMAIL="gmail-webhook@husam-gmail.iam.gserviceaccount.com"

# Grant permissions
echo "🔐 Granting permissions..."
gcloud projects add-iam-policy-binding husam-gmail \
    --member="serviceAccount:$SERVICE_ACCOUNT_EMAIL" \
    --role="roles/pubsub.publisher"

gcloud projects add-iam-policy-binding husam-gmail \
    --member="serviceAccount:$SERVICE_ACCOUNT_EMAIL" \
    --role="roles/pubsub.subscriber"

echo "✅ Setup complete!"
echo ""
echo "📝 Add these to your backend/.env file:"
echo "GOOGLE_PUBSUB_TOPIC=projects/husam-gmail/topics/gmail-notifications"
echo "GOOGLE_CLOUD_PROJECT_ID=husam-gmail"
echo "GOOGLE_SERVICE_ACCOUNT_EMAIL=$SERVICE_ACCOUNT_EMAIL"
echo ""
echo "🌐 Next: Create subscription with your webhook URL" 