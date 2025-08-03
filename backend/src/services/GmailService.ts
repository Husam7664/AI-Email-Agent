import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { User, IUser } from '../models/User';
import { Email, IEmail } from '../models/Email';
import winston from 'winston';

export class GmailService {
  private oauth2Client: OAuth2Client;
  private logger: winston.Logger;

  constructor() {
    // Debug logging to check environment variables
    console.log('GOOGLE_CLIENT_ID:', process.env['GOOGLE_CLIENT_ID'] ? 'SET' : 'NOT SET');
    console.log('GOOGLE_CLIENT_SECRET:', process.env['GOOGLE_CLIENT_SECRET'] ? 'SET' : 'NOT SET');
    console.log('GOOGLE_REDIRECT_URI:', process.env['GOOGLE_REDIRECT_URI']);
    
    // Temporarily hardcode for testing
    const clientId = process.env['GOOGLE_CLIENT_ID'] || '63172857781-c9uk9rekuk0pd2a9558leos1ta057bs1.apps.googleusercontent.com';
    const clientSecret = process.env['GOOGLE_CLIENT_SECRET'] || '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';
    const redirectUri = process.env['GOOGLE_REDIRECT_URI'] || 'http://localhost:5000/auth/google/callback';
    
    console.log('Using Client ID:', clientId);
    
    this.oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      redirectUri
    );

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
   * Initialize the Gmail service
   */
  async initialize(): Promise<void> {
    this.logger.info('Gmail service initialized');
  }

  /**
   * Get OAuth2 authorization URL
   */
  getAuthUrl(): string {
    const scopes = [
      'https://www.googleapis.com/auth/gmail.readonly',
      'https://www.googleapis.com/auth/gmail.modify',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile'
    ];

    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: scopes,
      prompt: 'consent'
    });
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
      const { tokens } = await this.oauth2Client.getToken(code);
      
      if (!tokens.access_token || !tokens.refresh_token) {
        throw new Error('Failed to get access and refresh tokens');
      }

      return {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expiry_date: tokens.expiry_date || Date.now() + 3600 * 1000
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
      this.oauth2Client.setCredentials({ access_token: accessToken });
      const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
      
      const profile = await gmail.users.getProfile({ userId: 'me' });
      const userInfo = await google.oauth2('v2').userinfo.get({
        auth: this.oauth2Client
      });

      return {
        email: userInfo.data.email || '',
        name: userInfo.data.name || ''
      };
    } catch (error) {
      this.logger.error('Error getting user profile:', error);
      throw error;
    }
  }

  /**
   * Set up Gmail push notifications using Google Cloud Pub/Sub
   */
  async setupPushNotifications(userId: string): Promise<void> {
    try {
      // For testing with mock user
      if (userId === 'mock-user-id') {
        this.logger.info('Mock user - skipping push notification setup');
        return;
      }

      const user = await User.findById(userId);
      if (!user || !user.accessToken) {
        throw new Error('User not found or no access token');
      }

      this.oauth2Client.setCredentials({ access_token: user.accessToken });
      const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

      // Set up Gmail watch for push notifications
      const watchResponse = await gmail.users.watch({
        userId: 'me',
        requestBody: {
          topicName: process.env['GOOGLE_PUBSUB_TOPIC'] || 'projects/your-project/topics/gmail-notifications',
          labelIds: ['INBOX'],
          labelFilterAction: 'include'
        }
      });

      this.logger.info(`Gmail watch set up for user ${userId}:`, watchResponse.data);
      
      // Store the historyId for future syncs
      if (watchResponse.data.historyId) {
        await User.findByIdAndUpdate(userId, {
          historyId: watchResponse.data.historyId,
          lastSync: new Date()
        });
      }
    } catch (error) {
      this.logger.error('Error setting up push notifications:', error);
      throw error;
    }
  }

  /**
   * Process incoming webhook notification from Google Cloud Pub/Sub
   */
  async processWebhookNotification(notification: any): Promise<void> {
    try {
      this.logger.info('Processing webhook notification:', notification);

      // Decode the Pub/Sub message
      const message = notification.message;
      if (!message || !message.data) {
        this.logger.warn('Invalid webhook notification format');
        return;
      }

      // Decode base64 data
      const decodedData = Buffer.from(message.data, 'base64').toString('utf-8');
      const gmailNotification = JSON.parse(decodedData);

      this.logger.info('Gmail notification data:', gmailNotification);

      // Extract user email from the notification
      const userEmail = gmailNotification.emailAddress;
      if (!userEmail) {
        this.logger.warn('No email address in notification');
        return;
      }

      // Find user by email
      const user = await User.findOne({ email: userEmail });
      if (!user) {
        this.logger.warn(`User not found for email: ${userEmail}`);
        return;
      }

      // Process the new emails
      await this.processNewEmails(user._id, gmailNotification.historyId);
    } catch (error) {
      this.logger.error('Error processing webhook notification:', error);
    }
  }

  /**
   * Process new emails based on history ID
   */
  private async processNewEmails(userId: string, historyId: string): Promise<void> {
    try {
      const user = await User.findById(userId);
      if (!user || !user.accessToken) {
        throw new Error('User not found or no access token');
      }

      this.oauth2Client.setCredentials({ access_token: user.accessToken });
      const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

      // Get history of changes
      const historyResponse = await gmail.users.history.list({
        userId: 'me',
        startHistoryId: historyId,
        historyTypes: ['messageAdded']
      });

      if (historyResponse.data.history) {
        for (const history of historyResponse.data.history) {
          if (history.messagesAdded) {
            for (const messageAdded of history.messagesAdded) {
              const messageId = messageAdded.message.id;
              
              // Get full message details
              const messageResponse = await gmail.users.messages.get({
                userId: 'me',
                id: messageId,
                format: 'full'
              });

              const message = messageResponse.data;
              const headers = message.payload?.headers || [];
              
              const email: Partial<IEmail> = {
                userId: user._id,
                messageId: messageId,
                provider: 'gmail',
                threadId: message.threadId,
                subject: this.getHeaderValue(headers, 'Subject') || '(No Subject)',
                from: this.getHeaderValue(headers, 'From') || '',
                to: this.getHeaderValue(headers, 'To') || user.email,
                snippet: message.snippet || '',
                body: this.extractBody(message.payload),
                receivedAt: new Date(parseInt(message.internalDate || '0')),
                isRead: message.labelIds?.includes('UNREAD') ? false : true
              };

              // Save to database
              const newEmail = new Email(email);
              await newEmail.save();
              
              this.logger.info(`New email saved: ${email.subject} from ${email.from}`);
            }
          }
        }
      }

      // Update user's historyId
      if (historyResponse.data.historyId) {
        await User.findByIdAndUpdate(userId, {
          historyId: historyResponse.data.historyId,
          lastSync: new Date()
        });
      }
    } catch (error) {
      this.logger.error('Error processing new emails:', error);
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
      this.oauth2Client.setCredentials({ refresh_token: refreshToken });
      const { credentials } = await this.oauth2Client.refreshAccessToken();
      
      return {
        access_token: credentials.access_token!,
        expiry_date: credentials.expiry_date || Date.now() + 3600 * 1000
      };
    } catch (error) {
      this.logger.error('Error refreshing access token:', error);
      throw error;
    }
  }

  /**
   * Fetch new emails for a user
   */
  async fetchNewEmails(userId: string): Promise<IEmail[]> {
    console.log('Fetching new emails for user:', userId);
    try {
      // For testing with mock user, try to fetch real Gmail data
      if (userId === 'mock-user-id') {
        try {
          // Use the real access token from OAuth flow
          const mockUserAccessToken = process.env['MOCK_USER_ACCESS_TOKEN'];
          
          if (mockUserAccessToken) {
            this.logger.info('Using real access token for mock user');
            
            this.oauth2Client.setCredentials({
              access_token: mockUserAccessToken
            });
            
            const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
            
            // Fetch recent emails
            const response = await gmail.users.messages.list({
              userId: 'me',
              maxResults: 20,
              labelIds: ['INBOX']
            });

            const emails: IEmail[] = [];

            if (response.data.messages) {
              for (const message of response.data.messages) {
                try {
                  const messageDetails = await gmail.users.messages.get({
                    userId: 'me',
                    id: message.id!
                  });

                  const headers = messageDetails.data.payload?.headers || [];
                  const subject = this.getHeaderValue(headers, 'Subject') || 'No Subject';
                  const from = this.getHeaderValue(headers, 'From') || 'Unknown Sender';
                  const to = this.getHeaderValue(headers, 'To') || 'hshshs8700@gmail.com';
                  const date = this.getHeaderValue(headers, 'Date');
                  
                  const snippet = messageDetails.data.snippet || '';
                  const body = this.extractBody(messageDetails.data.payload);

                  const email: IEmail = {
                    _id: message.id!,
                    userId: userId,
                    provider: 'gmail',
                    subject,
                    from,
                    to,
                    snippet,
                    body,
                    isRead: !messageDetails.data.labelIds?.includes('UNREAD'),
                    receivedAt: date ? new Date(date) : new Date(),
                    messageId: message.id!
                  };

                  emails.push(email);
                } catch (error) {
                  this.logger.error(`Error fetching message ${message.id}:`, error);
                }
              }
            }

            this.logger.info(`Fetched ${emails.length} real emails for mock user`);
            return emails;
          } else {
            this.logger.warn('No access token available for mock user, using mock data');
          }
          
        } catch (error) {
          this.logger.warn('Failed to fetch real emails for mock user, falling back to mock data:', error);
        }
        
        // Fallback to mock data if Gmail API fails or no token
        this.logger.info('Returning mock data for testing');
        return [
          {
            _id: 'mock-email-1',
            userId: 'mock-user-id',
            provider: 'gmail',
            subject: 'Welcome to Email Agent!',
            from: 'noreply@emailagent.com',
            to: 'hshshs8700@gmail.com',
            snippet: 'Thank you for connecting your Gmail account to Email Agent. You can now manage all your emails in one place.',
            isRead: false,
            receivedAt: new Date(Date.now() - 1000 * 60 * 60), // 1 hour ago
            messageId: 'mock-message-1'
          },
          {
            _id: 'mock-email-2',
            userId: 'mock-user-id',
            provider: 'gmail',
            subject: 'Your emails are being synced',
            from: 'system@emailagent.com',
            to: 'hshshs8700@gmail.com',
            snippet: 'We are currently syncing your emails. You will see your recent emails appear here shortly.',
            isRead: true,
            receivedAt: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
            messageId: 'mock-message-2'
          },
          {
            _id: 'mock-email-3',
            userId: 'mock-user-id',
            provider: 'gmail',
            subject: 'Real-time notifications enabled',
            from: 'notifications@emailagent.com',
            to: 'hshshs8700@gmail.com',
            snippet: 'Real-time email notifications have been enabled for your account. You will receive instant updates when new emails arrive.',
            isRead: false,
            receivedAt: new Date(Date.now() - 1000 * 60 * 15), // 15 minutes ago
            messageId: 'mock-message-3'
          }
        ];
      }

      // For real users, fetch from Gmail API
      const user = await User.findById(userId);
      if (!user || !user.accessToken) {
        throw new Error('User not found or no access token');
      }

      this.oauth2Client.setCredentials({ access_token: user.accessToken });
      const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

      // Fetch recent emails
      const response = await gmail.users.messages.list({
        userId: 'me',
        maxResults: 20,
        labelIds: ['INBOX']
      });

      const emails: IEmail[] = [];

      if (response.data.messages) {
        for (const message of response.data.messages) {
          try {
            const messageDetails = await gmail.users.messages.get({
              userId: 'me',
              id: message.id!
            });

            const headers = messageDetails.data.payload?.headers || [];
            const subject = this.getHeaderValue(headers, 'Subject') || 'No Subject';
            const from = this.getHeaderValue(headers, 'From') || 'Unknown Sender';
            const to = this.getHeaderValue(headers, 'To') || user.email;
            const date = this.getHeaderValue(headers, 'Date');
            
            const snippet = messageDetails.data.snippet || '';
            const body = this.extractBody(messageDetails.data.payload);

            const email: IEmail = {
              _id: message.id!,
              userId: userId,
              provider: 'gmail',
              subject,
              from,
              to,
              snippet,
              body,
              isRead: !messageDetails.data.labelIds?.includes('UNREAD'),
              receivedAt: date ? new Date(date) : new Date(),
              messageId: message.id!
            };

            emails.push(email);
          } catch (error) {
            this.logger.error(`Error fetching message ${message.id}:`, error);
          }
        }
      }

      this.logger.info(`Fetched ${emails.length} emails for user ${userId}`);
      return emails;
    } catch (error) {
      this.logger.error('Error fetching new emails:', error);
      throw error;
    }
  }

  /**
   * Send an email using Gmail API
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

      this.oauth2Client.setCredentials({ access_token: user.accessToken });
      const gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });

      // Create email message
      const message = this.createEmailMessage(emailData);
      
      // Send the email
      const response = await gmail.users.messages.send({
        userId: 'me',
        requestBody: {
          raw: message
        }
      });

      this.logger.info('Email sent successfully:', response.data);
      
      return {
        messageId: response.data.id || '',
        threadId: response.data.threadId || ''
      };
    } catch (error) {
      this.logger.error('Error sending email:', error);
      throw error;
    }
  }

  /**
   * Create email message in base64 format
   */
  private createEmailMessage(emailData: {
    to: string;
    subject: string;
    body: string;
    isHtml?: boolean;
  }): string {
    const boundary = 'boundary_' + Math.random().toString(36).substring(2);
    
    let message = '';
    message += `To: ${emailData.to}\r\n`;
    message += `Subject: ${emailData.subject}\r\n`;
    message += `MIME-Version: 1.0\r\n`;
    message += `Content-Type: multipart/alternative; boundary="${boundary}"\r\n\r\n`;
    
    // Plain text version
    message += `--${boundary}\r\n`;
    message += `Content-Type: text/plain; charset="UTF-8"\r\n\r\n`;
    message += `${emailData.body}\r\n\r\n`;
    
    // HTML version
    if (emailData.isHtml) {
      message += `--${boundary}\r\n`;
      message += `Content-Type: text/html; charset="UTF-8"\r\n\r\n`;
      message += `${emailData.body}\r\n\r\n`;
    }
    
    message += `--${boundary}--\r\n`;
    
    return Buffer.from(message).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /**
   * Extract header value from Gmail message headers
   */
  private getHeaderValue(headers: any[], name: string): string | undefined {
    const header = headers.find(h => h.name === name);
    return header?.value;
  }

  /**
   * Extract plain text body from Gmail message payload
   */
  private extractBody(payload: any): string {
    if (!payload) return '';

    if (payload.body?.data) {
      return Buffer.from(payload.body.data, 'base64').toString('utf-8');
    }

    if (payload.parts) {
      for (const part of payload.parts) {
        if (part.mimeType === 'text/plain' && part.body?.data) {
          return Buffer.from(part.body.data, 'base64').toString('utf-8');
        }
      }
    }

    return '';
  }

  /**
   * Extract HTML body from Gmail message payload
   */
  private extractBodyHtml(payload: any): string {
    if (!payload) return '';

    if (payload.parts) {
      for (const part of payload.parts) {
        if (part.mimeType === 'text/html' && part.body?.data) {
          return Buffer.from(part.body.data, 'base64').toString('utf-8');
        }
      }
    }

    return '';
  }
} 