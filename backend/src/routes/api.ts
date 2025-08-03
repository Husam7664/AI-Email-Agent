import express from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { Email } from '../models/Email';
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

// Middleware to authenticate requests
const authenticateToken = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  try {
    const token = req.cookies.auth_token || req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'No authentication token' });
    }

    const decoded = jwt.verify(token, process.env['JWT_SECRET'] || 'fallback-secret') as any;
    
    // For testing, create mock user instead of querying MongoDB
    if (decoded.userId === 'mock-user-id') {
      const mockUser = {
        _id: 'mock-user-id',
        email: decoded.email,
        name: 'hs hs',
        provider: decoded.provider,
        isActive: true,
        lastSync: new Date()
      };
      req.user = mockUser;
      next();
      return;
    }
    
    // Fallback to MongoDB for real users
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
};

/**
 * GET /api/emails
 * Get recent emails for the authenticated user
 */
router.get('/emails', authenticateToken, async (req, res) => {
  try {
    const { page = 1, limit = 20, provider } = req.query;

    // For testing, return mock emails
    if (req.user._id === 'mock-user-id') {
      // Fetch real emails from Gmail API for mock user
      try {
        const emails = await gmailService.fetchNewEmails(req.user._id);
        
        // Apply pagination
        const skip = (Number(page) - 1) * Number(limit);
        const paginatedEmails = emails.slice(skip, skip + Number(limit));

        res.json({
          emails: paginatedEmails,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total: emails.length,
            pages: Math.ceil(emails.length / Number(limit))
          }
        });
        return;
      } catch (error) {
        // Fallback to mock data if Gmail API fails
        const mockEmails = [
          {
            _id: 'mock-email-1',
            userId: 'mock-user-id',
            provider: 'gmail',
            subject: 'Welcome to Email Agent!',
            from: 'noreply@emailagent.com',
            to: req.user.email,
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
            to: req.user.email,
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
            to: req.user.email,
            snippet: 'Real-time email notifications have been enabled for your account. You will receive instant updates when new emails arrive.',
            isRead: false,
            receivedAt: new Date(Date.now() - 1000 * 60 * 15), // 15 minutes ago
            messageId: 'mock-message-3'
          }
        ];

        res.json({
          emails: mockEmails,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total: mockEmails.length,
            pages: 1
          }
        });
        return;
      }
    }

    // For real users, fetch from Gmail API
    let emails: any[] = [];

    if (req.user.provider === 'gmail') {
      emails = await gmailService.fetchNewEmails(req.user._id);
    } else if (req.user.provider === 'outlook') {
      emails = await outlookService.fetchNewEmails(req.user._id);
    }

    // Apply pagination
    const skip = (Number(page) - 1) * Number(limit);
    const paginatedEmails = emails.slice(skip, skip + Number(limit));

    res.json({
      emails: paginatedEmails,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total: emails.length,
        pages: Math.ceil(emails.length / Number(limit))
      }
    });
  } catch (error) {
    logger.error('Error fetching emails:', error);
    res.status(500).json({ error: 'Failed to fetch emails' });
  }
});

/**
 * GET /api/emails/:id
 * Get a specific email by ID
 */
router.get('/emails/:id', authenticateToken, async (req, res) => {
  try {
    const email = await Email.findOne({
      _id: req.params.id,
      userId: req.user._id
    }).lean();

    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    res.json(email);
  } catch (error) {
    logger.error('Error fetching email:', error);
    res.status(500).json({ error: 'Failed to fetch email' });
  }
});

/**
 * POST /api/emails/sync
 * Manually trigger email sync for the authenticated user
 */
router.post('/emails/sync', authenticateToken, async (req, res) => {
  try {
    let newEmails: any[] = [];

    // // For testing with mock user
    // if (req.user._id === 'mock-user-id') {
    //   try {
    //     // Fetch real new emails from Gmail API
    //     newEmails = await gmailService.fetchNewEmails(req.user._id);
    //   } catch (error) {
    //     // Fallback to mock data if Gmail API fails
    //     newEmails = [
    //       {
    //         _id: 'mock-email-4',
    //         userId: 'mock-user-id',
    //         provider: 'gmail',
    //         subject: 'New Email from Sync',
    //         from: 'test@example.com',
    //         to: req.user.email,
    //         snippet: 'This is a new email that was synced from your Gmail account.',
    //         isRead: false,
    //         receivedAt: new Date(),
    //         messageId: 'mock-message-4'
    //       }
    //     ];
    //   }
    // } else {
      // For real users, fetch from email service
      if (req.user.provider === 'gmail') {
        newEmails = await gmailService.fetchNewEmails(req.user._id);
      } else if (req.user.provider === 'outlook') {
        newEmails = await outlookService.fetchNewEmails(req.user._id);
      }
    // }

    res.json({
      message: 'Sync completed',
      newEmailsCount: newEmails.length,
      emails: newEmails
    });
  } catch (error) {
    logger.error('Error syncing emails:', error);
    res.status(500).json({ error: 'Failed to sync emails' });
  }
});

/**
 * POST /api/emails/send
 * Send an email using the authenticated user's account
 */
router.post('/emails/send', authenticateToken, async (req, res) => {
  try {
    const { to, subject, body, isHtml = false } = req.body;
    
    if (!to || !subject || !body) {
      return res.status(400).json({ error: 'To, subject, and body are required' });
    }

    // For testing, return mock response
    if (req.user._id === 'mock-user-id') {
      res.json({
        messageId: 'mock-message-' + Date.now(),
        threadId: 'mock-thread-' + Date.now(),
        message: 'Email sent successfully (mock)'
      });
      return;
    }

    // Send email based on provider
    let result;
    if (req.user.provider === 'gmail') {
      result = await gmailService.sendEmail(req.user._id, { to, subject, body, isHtml });
    } else if (req.user.provider === 'outlook') {
      result = await outlookService.sendEmail(req.user._id, { to, subject, body, isHtml });
    } else {
      return res.status(400).json({ error: 'Unsupported email provider' });
    }

    res.json({
      messageId: result.messageId,
      threadId: result.threadId,
      message: 'Email sent successfully'
    });
  } catch (error) {
    logger.error('Error sending email:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

/**
 * PUT /api/emails/:id/read
 * Mark an email as read
 */
router.put('/emails/:id/read', authenticateToken, async (req, res) => {
  try {
    const email = await Email.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id
      },
      { isRead: true },
      { new: true }
    );

    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    res.json(email);
  } catch (error) {
    logger.error('Error marking email as read:', error);
    res.status(500).json({ error: 'Failed to mark email as read' });
  }
});

/**
 * GET /api/stats
 * Get email statistics for the authenticated user
 */
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    // For testing, return real stats based on fetched emails
    if (req.user._id === 'mock-user-id') {
      try {
        // Fetch real emails to calculate stats
        const emails = await gmailService.fetchNewEmails(req.user._id);
        
        const totalEmails = emails.length;
        const unreadEmails = emails.filter(email => !email.isRead).length;
        
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayEmails = emails.filter(email => 
          new Date(email.receivedAt) >= today
        ).length;
        
        const providerStats = {
          gmail: emails.filter(email => email.provider === 'gmail').length,
          outlook: emails.filter(email => email.provider === 'outlook').length
        };
        
        res.json({
          totalEmails,
          unreadEmails,
          todayEmails,
          providerStats
        });
        return;
      } catch (error) {
        // Fallback to mock stats if Gmail API fails
        res.json({
          totalEmails: 3,
          unreadEmails: 2,
          todayEmails: 3,
          providerStats: {
            gmail: 3
          }
        });
        return;
      }
    }

    // Fallback to MongoDB for real users
    const totalEmails = await Email.countDocuments({ userId: req.user._id });
    const unreadEmails = await Email.countDocuments({
      userId: req.user._id,
      isRead: false
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayEmails = await Email.countDocuments({
      userId: req.user._id,
      receivedAt: { $gte: today }
    });

    const providerStats = await Email.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: '$provider', count: { $sum: 1 } } }
    ]);

    res.json({
      totalEmails,
      unreadEmails,
      todayEmails,
      providerStats: providerStats.reduce((acc, stat) => {
        acc[stat._id] = stat.count;
        return acc;
      }, {} as any)
    });
  } catch (error) {
    logger.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

/**
 * GET /api/user
 * Get current user information
 */
router.get('/user', authenticateToken, async (req, res) => {
  try {
    res.json({
      id: req.user._id,
      email: req.user.email,
      name: req.user.name,
      provider: req.user.provider,
      isActive: req.user.isActive,
      lastSync: req.user.lastSync
    });
  } catch (error) {
    logger.error('Error fetching user info:', error);
    res.status(500).json({ error: 'Failed to fetch user info' });
  }
});

export default router; 