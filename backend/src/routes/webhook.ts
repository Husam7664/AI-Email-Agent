import express from 'express';
import { GmailService } from '../services/GmailService';
import { OutlookService } from '../services/OutlookService';
import winston from 'winston';

const router = express.Router();
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

const gmailService = new GmailService();
const outlookService = new OutlookService();

/**
 * POST /webhook/gmail
 * Handle Gmail push notifications from Google Cloud Pub/Sub
 */
router.post('/gmail', async (req, res) => {
  try {
    logger.info('Received Gmail webhook notification');
    
    // Verify the request is from Google Cloud Pub/Sub
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.warn('Invalid or missing authorization header');
      return res.status(401).json({ error: 'Unauthorized' });
    }

    // Process the notification
    await gmailService.processWebhookNotification(req.body);
    
    res.status(200).json({ message: 'Notification processed successfully' });
  } catch (error) {
    logger.error('Error processing Gmail webhook:', error);
    res.status(500).json({ error: 'Failed to process notification' });
  }
});

/**
 * GET /webhook/gmail
 * Verify webhook endpoint (for Google Cloud Pub/Sub setup)
 */
router.get('/gmail', (req, res) => {
  res.status(200).json({ 
    message: 'Gmail webhook endpoint is active',
    timestamp: new Date().toISOString()
  });
});

/**
 * POST /webhook/outlook
 * Handle Microsoft Graph webhook notifications
 */
router.post('/outlook', async (req, res) => {
  try {
    const notification = req.body;
    
    logger.info('Received Outlook webhook notification:', notification);

    // Process the webhook notification
    await outlookService.processWebhookNotification(notification);

    res.status(200).json({ message: 'Outlook webhook processed successfully' });
  } catch (error) {
    logger.error('Error processing Outlook webhook:', error);
    res.status(500).json({ error: 'Failed to process Outlook webhook' });
  }
});

/**
 * GET /webhook/outlook
 * Handle Microsoft Graph webhook validation
 */
router.get('/outlook', (req, res) => {
  try {
    const { validationToken } = req.query;
    
    if (validationToken) {
      logger.info('Outlook webhook validation request');
      res.status(200).send(validationToken);
    } else {
      res.status(400).json({ error: 'No validation token provided' });
    }
  } catch (error) {
    logger.error('Error handling Outlook webhook validation:', error);
    res.status(500).json({ error: 'Failed to validate webhook' });
  }
});

/**
 * POST /webhook/test
 * Test endpoint for webhook functionality
 */
router.post('/test', (req, res) => {
  logger.info('Test webhook received:', req.body);
  res.status(200).json({ message: 'Test webhook received successfully' });
});

export default router; 