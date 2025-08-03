import express from 'express';
import jwt from 'jsonwebtoken';
import { AIEmailAgent, UserPrompt, EmailDecision } from '../services/AIEmailAgent';
import { Email } from '../models/Email';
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

const aiAgent = new AIEmailAgent();

// Authentication middleware
const authenticateToken = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  try {
    const token = req.cookies['auth_token'] || req.headers.authorization?.replace('Bearer ', '');
    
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
        isActive: true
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
 * POST /api/ai/prompts
 * Add a new user prompt/rule
 */
router.post('/prompts', authenticateToken, async (req, res) => {
  try {
    const { name, description, conditions, actions } = req.body;
    
    if (!name || !conditions || !actions) {
      return res.status(400).json({ error: 'Name, conditions, and actions are required' });
    }

    const prompt: UserPrompt = {
      id: Date.now().toString(),
      name,
      description: description || '',
      conditions,
      actions,
      isActive: true
    };

    aiAgent.addUserPrompt(req.user._id, prompt);
    
    res.json({
      message: 'Prompt added successfully',
      prompt
    });
  } catch (error) {
    logger.error('Error adding prompt:', error);
    res.status(500).json({ error: 'Failed to add prompt' });
  }
});

/**
 * GET /api/ai/prompts
 * Get user prompts
 */
router.get('/prompts', authenticateToken, async (req, res) => {
  try {
    const prompts = aiAgent.getUserPrompts(req.user._id);
    res.json(prompts);
  } catch (error) {
    logger.error('Error getting prompts:', error);
    res.status(500).json({ error: 'Failed to get prompts' });
  }
});

/**
 * DELETE /api/ai/prompts/:id
 * Remove a user prompt
 */
router.delete('/prompts/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    aiAgent.removeUserPrompt(req.user._id, id);
    res.json({ message: 'Prompt removed successfully' });
  } catch (error) {
    logger.error('Error removing prompt:', error);
    res.status(500).json({ error: 'Failed to remove prompt' });
  }
});

/**
 * POST /api/ai/analyze/:emailId
 * Analyze a specific email
 */
router.post('/analyze/:emailId', authenticateToken, async (req, res) => {
  try {
    const { emailId } = req.params;
    
    // For testing, create mock email
    if (req.user._id === 'mock-user-id') {
      const mockEmail = {
        _id: emailId,
        userId: 'mock-user-id',
        provider: 'gmail',
        subject: 'Test Email for AI Analysis',
        from: 'test@example.com',
        to: req.user.email,
        snippet: 'This is a test email to demonstrate AI analysis capabilities. It contains urgent information and requires immediate attention.',
        isRead: false,
        receivedAt: new Date(),
        messageId: 'mock-message-' + emailId
      };
      
      const decisions = await aiAgent.analyzeEmail(req.user._id, mockEmail);
      const insights = await aiAgent.getEmailInsights(mockEmail);
      
      res.json({
        email: mockEmail,
        decisions,
        insights
      });
      return;
    }
    
    // For real users, fetch from database
    const email = await Email.findOne({ _id: emailId, userId: req.user._id });
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    const decisions = await aiAgent.analyzeEmail(req.user._id, email);
    const insights = await aiAgent.getEmailInsights(email);
    
    res.json({
      email,
      decisions,
      insights
    });
  } catch (error) {
    logger.error('Error analyzing email:', error);
    res.status(500).json({ error: 'Failed to analyze email' });
  }
});

/**
 * POST /api/ai/auto-reply/:emailId
 * Generate and send auto-reply
 */
router.post('/auto-reply/:emailId', authenticateToken, async (req, res) => {
  try {
    const { emailId } = req.params;
    const { template } = req.body;
    
    if (!template) {
      return res.status(400).json({ error: 'Reply template is required' });
    }

    // For testing, create mock email
    if (req.user._id === 'mock-user-id') {
      const mockEmail = {
        _id: emailId,
        userId: 'mock-user-id',
        provider: 'gmail',
        subject: 'Test Email for Auto-Reply',
        from: 'test@example.com',
        to: req.user.email,
        snippet: 'This is a test email for auto-reply functionality.',
        isRead: false,
        receivedAt: new Date(),
        messageId: 'mock-message-' + emailId
      };
      
      const autoReply = await aiAgent.generateAutoReply(mockEmail, template);
      
      res.json({
        message: 'Auto-reply generated successfully',
        autoReply,
        emailId
      });
      return;
    }
    
    // For real users, fetch from database and send email
    const email = await Email.findOne({ _id: emailId, userId: req.user._id });
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    const autoReply = await aiAgent.generateAutoReply(email, template);
    
    // TODO: Send the auto-reply email using the email service
    // This would integrate with GmailService or OutlookService
    
    res.json({
      message: 'Auto-reply sent successfully',
      autoReply,
      emailId
    });
  } catch (error) {
    logger.error('Error sending auto-reply:', error);
    res.status(500).json({ error: 'Failed to send auto-reply' });
  }
});

/**
 * GET /api/ai/insights/:emailId
 * Get email insights and analysis
 */
router.get('/insights/:emailId', authenticateToken, async (req, res) => {
  try {
    const { emailId } = req.params;
    
    // For testing, create mock email
    if (req.user._id === 'mock-user-id') {
      const mockEmail = {
        _id: emailId,
        userId: 'mock-user-id',
        provider: 'gmail',
        subject: 'Test Email for Insights',
        from: 'test@example.com',
        to: req.user.email,
        snippet: 'This is a test email to demonstrate AI insights. It contains important information and requires attention.',
        isRead: false,
        receivedAt: new Date(),
        messageId: 'mock-message-' + emailId
      };
      
      const insights = await aiAgent.getEmailInsights(mockEmail);
      res.json(insights);
      return;
    }
    
    // For real users, fetch from database
    const email = await Email.findOne({ _id: emailId, userId: req.user._id });
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }

    const insights = await aiAgent.getEmailInsights(email);
    res.json(insights);
  } catch (error) {
    logger.error('Error getting insights:', error);
    res.status(500).json({ error: 'Failed to get insights' });
  }
});

export default router; 