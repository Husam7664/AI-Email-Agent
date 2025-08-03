import express from 'express';
import { GmailService } from '../services/GmailService';
import { OutlookService } from '../services/OutlookService';
import { User } from '../models/User';
import jwt from 'jsonwebtoken';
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
 * GET /auth/google
 * Redirect to Google OAuth
 */
router.get('/google', (req, res) => {
  try {
    const authUrl = gmailService.getAuthUrl();
    res.redirect(authUrl);
  } catch (error) {
    logger.error('Error generating Google auth URL:', error);
    res.status(500).json({ error: 'Failed to generate auth URL' });
  }
});

/**
 * GET /auth/google/callback
 * Handle Google OAuth callback
 */
router.get('/google/callback', async (req, res) => {
  try {
    console.log('=== Google OAuth Callback Debug ===');
    console.log('Query params:', req.query);

    const { code } = req.query;

    if (!code || typeof code !== 'string') {
      console.log('Error: No authorization code');
      return res.status(400).json({ error: 'Authorization code is required' });
    }

    console.log('Authorization code received, exchanging for tokens...');

    // Exchange code for tokens
    const tokens = await gmailService.getTokensFromCode(code);
    console.log('Tokens received successfully');

    // Get user profile
    const profile = await gmailService.getUserProfile(tokens.access_token);
    console.log('User profile:', profile);

    // For testing, skip MongoDB operations and create a mock user
    console.log('Creating mock user for testing...');
    const mockUser = {
      _id: 'mock-user-id',
      email: profile.email,
      name: profile.name,
      provider: 'gmail',
      isActive: true,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      tokenExpiry: tokens.expiry_date
    };

    console.log('Mock user created:', mockUser);

    // Store access token in environment for GmailService to use
    process.env['MOCK_USER_ACCESS_TOKEN'] = tokens.access_token;
    console.log('Access token stored for mock user');

    // Set up push notifications
    await gmailService.setupPushNotifications(mockUser._id);
    console.log('Push notifications set up');

    // Generate JWT token
    const token = jwt.sign(
      { userId: mockUser._id, email: mockUser.email, provider: mockUser.provider },
      process.env['JWT_SECRET'] || 'fallback-secret',
      { expiresIn: '7d' }
    );
    console.log('JWT token generated');

    // Set JWT as cookie
    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: process.env['NODE_ENV'] === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: 'lax'
    });
    console.log('Cookie set');

    // Redirect to frontend with success
    const redirectUrl = `${process.env['FRONTEND_URL'] || 'http://localhost:3000'}/auth/success?provider=gmail&email=${encodeURIComponent(profile.email)}`;
    console.log('Redirecting to:', redirectUrl);
    res.redirect(redirectUrl);

  } catch (error) {
    console.log('Error in Google OAuth callback:', error);
    logger.error('Error in Google OAuth callback:', error);
    res.redirect(`${process.env['FRONTEND_URL'] || 'http://localhost:3000'}/auth/error?message=${encodeURIComponent('Authentication failed')}`);
  }
});

/**
 * GET /auth/microsoft
 * Redirect to Microsoft OAuth
 */
router.get('/microsoft', (req, res) => {
  try {
    const authUrl = outlookService.getAuthUrl();
    res.redirect(authUrl);
  } catch (error) {
    logger.error('Error generating Microsoft auth URL:', error);
    res.status(500).json({ error: 'Failed to generate auth URL' });
  }
});

/**
 * GET /auth/microsoft/callback
 * Handle Microsoft OAuth callback
 */
router.get('/microsoft/callback', async (req, res) => {
  try {
    const { code } = req.query;
    
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: 'Authorization code is required' });
    }

    // Exchange code for tokens
    const tokens = await outlookService.getTokensFromCode(code);
    
    // Get user profile
    const profile = await outlookService.getUserProfile(tokens.access_token);
    
    // Find or create user
    let user = await User.findOne({ email: profile.email });
    
    if (user) {
      // Update existing user
      user.accessToken = tokens.access_token;
      user.refreshToken = tokens.refresh_token;
      user.tokenExpiry = new Date(tokens.expiry_date);
      user.isActive = true;
      await user.save();
    } else {
      // Create new user
      user = new User({
        email: profile.email,
        name: profile.name,
        provider: 'outlook',
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        tokenExpiry: new Date(tokens.expiry_date),
        isActive: true
      });
      await user.save();
    }

    // Set up webhook subscription
    await outlookService.setupWebhookSubscription(user._id.toString());

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id, email: user.email, provider: user.provider },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '7d' }
    );

    // Set JWT as cookie
    res.cookie('auth_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      sameSite: 'lax'
    });

    // Redirect to frontend with success
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/success?provider=outlook&email=${encodeURIComponent(profile.email)}`);
    
  } catch (error) {
    logger.error('Error in Microsoft OAuth callback:', error);
    res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/error?message=${encodeURIComponent('Authentication failed')}`);
  }
});

/**
 * POST /auth/logout
 * Logout user
 */
router.post('/logout', (req, res) => {
  res.clearCookie('auth_token');
  res.json({ message: 'Logged out successfully' });
});

/**
 * GET /auth/me
 * Get current user info
 */
router.get('/me', async (req, res) => {
  try {
    const token = req.cookies['auth_token'];
    
    if (!token) {
      return res.status(401).json({ error: 'No authentication token' });
    }

    const decoded = jwt.verify(token, process.env['JWT_SECRET'] || 'fallback-secret') as any;
    
    // For testing, return mock user instead of querying MongoDB
    if (decoded.userId === 'mock-user-id') {
      const mockUser = {
        id: 'mock-user-id',
        email: decoded.email,
        name: 'hs hs',
        provider: decoded.provider,
        isActive: true
      };
      res.json(mockUser);
      return;
    }
    
    // Fallback to MongoDB for real users
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    res.json({
      id: user._id,
      email: user.email,
      name: user.name,
      provider: user.provider,
      isActive: user.isActive
    });
  } catch (error) {
    logger.error('Error getting user info:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
});

export default router; 