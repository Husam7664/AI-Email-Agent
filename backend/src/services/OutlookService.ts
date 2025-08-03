import { Client } from '@microsoft/microsoft-graph-client';
import { ConfidentialClientApplication } from '@azure/msal-node';
import { User, IUser } from '../models/User';
import { Email, IEmail } from '../models/Email';
import winston from 'winston';

export class OutlookService {
  private msalConfig: any;
  private logger: winston.Logger;

  constructor() {
    this.msalConfig = {
      auth: {
        clientId: process.env.MICROSOFT_CLIENT_ID!,
        clientSecret: process.env.MICROSOFT_CLIENT_SECRET!,
        authority: `https://login.microsoftonline.com/${process.env.MICROSOFT_TENANT_ID || 'common'}`
      }
    };

    this.logger = winston.createLogger({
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
  }

  /**
   * Initialize the Outlook service
   */
  async initialize(): Promise<void> {
    this.logger.info('Outlook service initialized');
  }

  /**
   * Get OAuth2 authorization URL
   */
  getAuthUrl(): string {
    const msalInstance = new ConfidentialClientApplication(this.msalConfig);
    
    const authUrl = msalInstance.getAuthCodeUrl({
      scopes: [
        'https://graph.microsoft.com/Mail.Read',
        'https://graph.microsoft.com/Mail.ReadWrite',
        'https://graph.microsoft.com/User.Read',
        'offline_access'
      ],
      redirectUri: process.env.MICROSOFT_REDIRECT_URI,
      prompt: 'consent'
    });

    return authUrl;
  }

  /**
   * Exchange authorization code for tokens
   */
  async getTokensFromCode(code: string): Promise<{
    access_token: string;
    refresh_token: string;
    expiry_date: number;
  }> {
    try {
      const msalInstance = new ConfidentialClientApplication(this.msalConfig);
      
      const response = await msalInstance.acquireTokenByCode({
        code,
        scopes: [
          'https://graph.microsoft.com/Mail.Read',
          'https://graph.microsoft.com/Mail.ReadWrite',
          'https://graph.microsoft.com/User.Read',
          'offline_access'
        ],
        redirectUri: process.env.MICROSOFT_REDIRECT_URI
      });

      if (!response?.accessToken || !response?.refreshToken) {
        throw new Error('Failed to get access and refresh tokens');
      }

      return {
        access_token: response.accessToken,
        refresh_token: response.refreshToken,
        expiry_date: Date.now() + (response.expiresIn * 1000)
      };
    } catch (error) {
      this.logger.error('Error getting tokens from code:', error);
      throw error;
    }
  }

  /**
   * Get user profile information
   */
  async getUserProfile(accessToken: string): Promise<{
    email: string;
    name: string;
  }> {
    try {
      const graphClient = Client.init({
        authProvider: (done) => {
          done(null, accessToken);
        }
      });

      const user = await graphClient.api('/me').get();

      return {
        email: user.mail || user.userPrincipalName,
        name: user.displayName
      };
    } catch (error) {
      this.logger.error('Error getting user profile:', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshAccessToken(refreshToken: string): Promise<{
    access_token: string;
    expiry_date: number;
  }> {
    try {
      const msalInstance = new ConfidentialClientApplication(this.msalConfig);
      
      const response = await msalInstance.acquireTokenByRefreshToken({
        refreshToken,
        scopes: [
          'https://graph.microsoft.com/Mail.Read',
          'https://graph.microsoft.com/Mail.ReadWrite',
          'https://graph.microsoft.com/User.Read',
          'offline_access'
        ]
      });

      if (!response?.accessToken) {
        throw new Error('Failed to refresh access token');
      }

      return {
        access_token: response.accessToken,
        expiry_date: Date.now() + (response.expiresIn * 1000)
      };
    } catch (error) {
      this.logger.error('Error refreshing access token:', error);
      throw error;
    }
  }

  /**
   * Set up webhook subscription for Outlook
   */
  async setupWebhookSubscription(userId: string): Promise<void> {
    try {
      const user = await User.findById(userId);
      if (!user || user.provider !== 'outlook') {
        throw new Error('User not found or not an Outlook user');
      }

      // Refresh token if needed
      if (new Date() >= user.tokenExpiry) {
        const newTokens = await this.refreshAccessToken(user.refreshToken);
        await User.findByIdAndUpdate(userId, {
          accessToken: newTokens.access_token,
          tokenExpiry: new Date(newTokens.expiry_date)
        });
        user.accessToken = newTokens.access_token;
      }

      const graphClient = Client.init({
        authProvider: (done) => {
          done(null, user.accessToken);
        }
      });

      // Create subscription for new messages
      const subscription = await graphClient.api('/subscriptions').post({
        changeType: 'created',
        notificationUrl: `${process.env.BACKEND_URL || 'http://localhost:5000'}/webhook/outlook`,
        resource: '/me/messages',
        expirationDateTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days
        clientState: userId // Use userId as client state for validation
      });

      this.logger.info(`Outlook webhook subscription created for user ${userId}:`, subscription);
    } catch (error) {
      this.logger.error('Error setting up Outlook webhook subscription:', error);
      throw error;
    }
  }

  /**
   * Fetch new emails from Outlook
   */
  async fetchNewEmails(userId: string): Promise<IEmail[]> {
    try {
      const user = await User.findById(userId);
      if (!user || user.provider !== 'outlook') {
        throw new Error('User not found or not an Outlook user');
      }

      // Refresh token if needed
      if (new Date() >= user.tokenExpiry) {
        const newTokens = await this.refreshAccessToken(user.refreshToken);
        await User.findByIdAndUpdate(userId, {
          accessToken: newTokens.access_token,
          tokenExpiry: new Date(newTokens.expiry_date)
        });
        user.accessToken = newTokens.access_token;
      }

      const graphClient = Client.init({
        authProvider: (done) => {
          done(null, user.accessToken);
        }
      });

      // Get recent messages
      const messages = await graphClient.api('/me/messages')
        .top(50)
        .orderby('receivedDateTime desc')
        .select('id,subject,from,toRecipients,ccRecipients,bccRecipients,body,receivedDateTime,isRead,conversationId')
        .get();

      const newEmails: IEmail[] = [];

      for (const message of messages.value) {
        // Check if email already exists
        const existingEmail = await Email.findOne({
          messageId: message.id,
          provider: 'outlook'
        });

        if (!existingEmail) {
          const email: Partial<IEmail> = {
            userId: user._id,
            messageId: message.id,
            provider: 'outlook',
            threadId: message.conversationId,
            subject: message.subject || '(No Subject)',
            from: message.from?.emailAddress?.address || '',
            to: message.toRecipients?.map(r => r.emailAddress?.address || '') || [],
            cc: message.ccRecipients?.map(r => r.emailAddress?.address || '') || [],
            bcc: message.bccRecipients?.map(r => r.emailAddress?.address || '') || [],
            body: message.body?.content || '',
            bodyHtml: message.body?.contentType === 'html' ? message.body.content : undefined,
            snippet: this.extractSnippet(message.body?.content || ''),
            receivedAt: new Date(message.receivedDateTime),
            isRead: message.isRead || false,
            metadata: {
              outlookMessageId: message.id,
              conversationId: message.conversationId
            }
          };

          const newEmail = new Email(email);
          await newEmail.save();
          newEmails.push(newEmail);
        }
      }

      this.logger.info(`Fetched ${newEmails.length} new emails for user ${userId}`);
      return newEmails;
    } catch (error) {
      this.logger.error('Error fetching new emails:', error);
      throw error;
    }
  }

  /**
   * Process webhook notification from Microsoft Graph
   */
  async processWebhookNotification(notification: any): Promise<void> {
    try {
      const { value } = notification;
      
      for (const change of value) {
        const userId = change.clientState; // We stored userId as clientState
        
        if (change.resourceData) {
          // Fetch the full message details
          const user = await User.findById(userId);
          if (!user || user.provider !== 'outlook') {
            continue;
          }

          // Refresh token if needed
          if (new Date() >= user.tokenExpiry) {
            const newTokens = await this.refreshAccessToken(user.refreshToken);
            await User.findByIdAndUpdate(userId, {
              accessToken: newTokens.access_token,
              tokenExpiry: new Date(newTokens.expiry_date)
            });
            user.accessToken = newTokens.access_token;
          }

          const graphClient = Client.init({
            authProvider: (done) => {
              done(null, user.accessToken);
            }
          });

          // Get the full message
          const message = await graphClient.api(`/me/messages/${change.resourceData.id}`)
            .select('id,subject,from,toRecipients,ccRecipients,bccRecipients,body,receivedDateTime,isRead,conversationId')
            .get();

          // Check if email already exists
          const existingEmail = await Email.findOne({
            messageId: message.id,
            provider: 'outlook'
          });

          if (!existingEmail) {
            const email: Partial<IEmail> = {
              userId: user._id,
              messageId: message.id,
              provider: 'outlook',
              threadId: message.conversationId,
              subject: message.subject || '(No Subject)',
              from: message.from?.emailAddress?.address || '',
              to: message.toRecipients?.map(r => r.emailAddress?.address || '') || [],
              cc: message.ccRecipients?.map(r => r.emailAddress?.address || '') || [],
              bcc: message.bccRecipients?.map(r => r.emailAddress?.address || '') || [],
              body: message.body?.content || '',
              bodyHtml: message.body?.contentType === 'html' ? message.body.content : undefined,
              snippet: this.extractSnippet(message.body?.content || ''),
              receivedAt: new Date(message.receivedDateTime),
              isRead: message.isRead || false,
              metadata: {
                outlookMessageId: message.id,
                conversationId: message.conversationId
              }
            };

            const newEmail = new Email(email);
            await newEmail.save();
            
            this.logger.info(`Processed new Outlook email for user ${userId}: ${message.subject}`);
          }
        }
      }
    } catch (error) {
      this.logger.error('Error processing webhook notification:', error);
      throw error;
    }
  }

  /**
   * Send an email using Microsoft Graph API
   */
  async sendEmail(userId: string, emailData: {
    to: string;
    subject: string;
    body: string;
    isHtml?: boolean;
  }): Promise<{ messageId: string; threadId: string }> {
    try {
      // Get user's access token (in production, fetch from database)
      const user = await User.findById(userId);
      if (!user || !user.accessToken) {
        throw new Error('User not found or no access token');
      }

      const client = Client.init({
        authProvider: (done) => {
          done(null, user.accessToken);
        }
      });

      // Create email message
      const message = {
        subject: emailData.subject,
        body: {
          contentType: emailData.isHtml ? 'HTML' : 'Text',
          content: emailData.body
        },
        toRecipients: [
          {
            emailAddress: {
              address: emailData.to
            }
          }
        ]
      };

      // Send the email
      const response = await client
        .api('/me/sendMail')
        .post({
          message: message,
          saveToSentItems: true
        });

      this.logger.info('Email sent successfully via Outlook');
      
      return {
        messageId: 'outlook-' + Date.now(),
        threadId: 'outlook-thread-' + Date.now()
      };
    } catch (error) {
      this.logger.error('Error sending email via Outlook:', error);
      throw error;
    }
  }

  /**
   * Extract snippet from email body
   */
  private extractSnippet(content: string): string {
    if (!content) return '';
    
    // Remove HTML tags and get first 200 characters
    const plainText = content.replace(/<[^>]*>/g, '');
    return plainText.substring(0, 200) + (plainText.length > 200 ? '...' : '');
  }
} 