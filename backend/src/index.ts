import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import session from 'express-session';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
// import mongoose from 'mongoose';
import winston from 'winston';

// Import routes
import authRoutes from './routes/auth';
import apiRoutes from './routes/api';
import webhookRoutes from './routes/webhook';
import aiRoutes from './routes/ai';

// Import services
import { GmailService } from './services/GmailService';
import { OutlookService } from './services/OutlookService';

// Load environment variables
dotenv.config();

// Debug logging to check environment variables
console.log('=== Environment Variables Debug ===');
console.log('GOOGLE_CLIENT_ID:', process.env['GOOGLE_CLIENT_ID'] ? 'SET' : 'NOT SET');
console.log('GOOGLE_CLIENT_SECRET:', process.env['GOOGLE_CLIENT_SECRET'] ? 'SET' : 'NOT SET');
console.log('GOOGLE_REDIRECT_URI:', process.env['GOOGLE_REDIRECT_URI']);
console.log('==================================');

// Configure logger
const logger = winston.createLogger({
  level: process.env['LOG_LEVEL'] || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

const app = express();
const PORT = process.env['PORT'] || 5000;

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env['NODE_ENV'] === 'production' 
    ? ['https://yourdomain.com'] 
    : ['http://localhost:3000'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(session({
  secret: process.env['SESSION_SECRET'] || 'fallback-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env['NODE_ENV'] === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));
app.use(limiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Routes
app.use('/auth', authRoutes);
app.use('/api', apiRoutes);
app.use('/webhook', webhookRoutes);
app.use('/api/ai', aiRoutes);

// Error handling middleware
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env['NODE_ENV'] === 'development' ? err.message : 'Something went wrong'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Database connection - Temporarily disabled for testing
const connectDB = async (): Promise<void> => {
  try {
    // Temporarily skip MongoDB connection for testing
    logger.info('MongoDB connection skipped for testing - using in-memory storage');
    return;
    
    // const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/email-agent';
    // await mongoose.connect(mongoUri);
    // logger.info('Connected to MongoDB');
  } catch (error) {
    logger.error('MongoDB connection error:', error);
    // Don't exit for now - just log the error
    logger.info('Continuing without MongoDB connection');
  }
};

// Initialize services
const initializeServices = async (): Promise<void> => {
  try {
    // Initialize Gmail service
    const gmailService = new GmailService();
    await gmailService.initialize();
    
    // Initialize Outlook service
    const outlookService = new OutlookService();
    await outlookService.initialize();
    
    logger.info('Services initialized successfully');
  } catch (error) {
    logger.error('Service initialization error:', error);
  }
};

// Start server
const startServer = async (): Promise<void> => {
  try {
    await connectDB();
    await initializeServices();
    
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env['NODE_ENV']}`);
      logger.info(`Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  // mongoose.connection.close(() => {
  //   logger.info('MongoDB connection closed');
  //   process.exit(0);
  // });
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  // mongoose.connection.close(() => {
  //   logger.info('MongoDB connection closed');
  //   process.exit(0);
  // });
  process.exit(0);
});

// Start the server
startServer();