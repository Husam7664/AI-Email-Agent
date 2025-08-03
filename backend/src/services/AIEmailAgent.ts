import { IEmail } from '../models/Email';
import winston from 'winston';

export interface EmailDecision {
  action: 'reply' | 'forward' | 'categorize' | 'archive' | 'flag' | 'ignore';
  priority: 'high' | 'medium' | 'low';
  category?: string;
  autoReply?: string;
  forwardTo?: string;
  reason: string;
  confidence: number;
}

export interface UserPrompt {
  id: string;
  name: string;
  description: string;
  conditions: {
    keywords?: string[];
    senders?: string[];
    subjects?: string[];
    urgency?: 'high' | 'medium' | 'low';
  };
  actions: {
    type: 'reply' | 'forward' | 'categorize' | 'archive' | 'flag';
    template?: string;
    forwardTo?: string;
    category?: string;
  };
  isActive: boolean;
}

export class AIEmailAgent {
  private logger: winston.Logger;
  private userPrompts: Map<string, UserPrompt[]> = new Map();

  constructor() {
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
   * Initialize the AI agent
   */
  async initialize(): Promise<void> {
    this.logger.info('AI Email Agent initialized');
  }

  /**
   * Add a user prompt/rule
   */
  addUserPrompt(userId: string, prompt: UserPrompt): void {
    if (!this.userPrompts.has(userId)) {
      this.userPrompts.set(userId, []);
    }
    this.userPrompts.get(userId)!.push(prompt);
    this.logger.info(`Added prompt for user ${userId}: ${prompt.name}`);
  }

  /**
   * Remove a user prompt
   */
  removeUserPrompt(userId: string, promptId: string): void {
    const prompts = this.userPrompts.get(userId);
    if (prompts) {
      const index = prompts.findIndex(p => p.id === promptId);
      if (index !== -1) {
        prompts.splice(index, 1);
        this.logger.info(`Removed prompt ${promptId} for user ${userId}`);
      }
    }
  }

  /**
   * Get user prompts
   */
  getUserPrompts(userId: string): UserPrompt[] {
    return this.userPrompts.get(userId) || [];
  }

  /**
   * Analyze an email and make decisions based on user prompts
   */
  async analyzeEmail(userId: string, email: IEmail): Promise<EmailDecision[]> {
    const prompts = this.getUserPrompts(userId);
    const decisions: EmailDecision[] = [];

    for (const prompt of prompts) {
      if (!prompt.isActive) continue;

      const shouldApply = this.evaluateConditions(email, prompt.conditions);
      
      if (shouldApply) {
        const decision = this.createDecision(email, prompt);
        decisions.push(decision);
        this.logger.info(`Applied prompt "${prompt.name}" to email ${email._id}`);
      }
    }

    // If no specific rules match, apply default analysis
    if (decisions.length === 0) {
      decisions.push(this.defaultAnalysis(email));
    }

    return decisions;
  }

  /**
   * Evaluate if email matches prompt conditions
   */
  private evaluateConditions(email: IEmail, conditions: UserPrompt['conditions']): boolean {
    const content = `${email.subject} ${email.snippet}`.toLowerCase();
    
    // Check keywords
    if (conditions.keywords && conditions.keywords.length > 0) {
      const hasKeyword = conditions.keywords.some(keyword => 
        content.includes(keyword.toLowerCase())
      );
      if (!hasKeyword) return false;
    }

    // Check senders
    if (conditions.senders && conditions.senders.length > 0) {
      const senderMatch = conditions.senders.some(sender => 
        email.from.toLowerCase().includes(sender.toLowerCase())
      );
      if (!senderMatch) return false;
    }

    // Check subjects
    if (conditions.subjects && conditions.subjects.length > 0) {
      const subjectMatch = conditions.subjects.some(subject => 
        email.subject.toLowerCase().includes(subject.toLowerCase())
      );
      if (!subjectMatch) return false;
    }

    return true;
  }

  /**
   * Create decision based on prompt
   */
  private createDecision(email: IEmail, prompt: UserPrompt): EmailDecision {
    const priority = this.determinePriority(email);
    
    return {
      action: prompt.actions.type,
      priority,
      category: prompt.actions.category,
      autoReply: prompt.actions.template,
      forwardTo: prompt.actions.forwardTo,
      reason: `Matched rule: ${prompt.name}`,
      confidence: 0.9
    };
  }

  /**
   * Default email analysis when no rules match
   */
  private defaultAnalysis(email: IEmail): EmailDecision {
    const priority = this.determinePriority(email);
    const action = this.determineDefaultAction(email);
    
    return {
      action,
      priority,
      reason: 'Default analysis - no specific rules matched',
      confidence: 0.6
    };
  }

  /**
   * Determine email priority based on content analysis
   */
  private determinePriority(email: IEmail): 'high' | 'medium' | 'low' {
    const content = `${email.subject} ${email.snippet}`.toLowerCase();
    
    // High priority indicators
    const highPriorityKeywords = ['urgent', 'asap', 'emergency', 'important', 'critical', 'deadline'];
    const hasHighPriority = highPriorityKeywords.some(keyword => content.includes(keyword));
    if (hasHighPriority) return 'high';

    // Medium priority indicators
    const mediumPriorityKeywords = ['meeting', 'call', 'discussion', 'review', 'update'];
    const hasMediumPriority = mediumPriorityKeywords.some(keyword => content.includes(keyword));
    if (hasMediumPriority) return 'medium';

    return 'low';
  }

  /**
   * Determine default action based on email characteristics
   */
  private determineDefaultAction(email: IEmail): EmailDecision['action'] {
    const content = `${email.subject} ${email.snippet}`.toLowerCase();
    
    // Auto-reply for common inquiries
    if (content.includes('inquiry') || content.includes('question') || content.includes('help')) {
      return 'reply';
    }
    
    // Forward for specific topics
    if (content.includes('support') || content.includes('technical')) {
      return 'forward';
    }
    
    // Categorize based on content
    if (content.includes('newsletter') || content.includes('promotion')) {
      return 'categorize';
    }
    
    return 'ignore';
  }

  /**
   * Generate auto-reply content
   */
  async generateAutoReply(email: IEmail, template: string): Promise<string> {
    // Simple template replacement
    let reply = template
      .replace('{sender}', email.from)
      .replace('{subject}', email.subject)
      .replace('{date}', new Date().toLocaleDateString());

    // Add AI-generated content based on email content
    if (email.snippet.includes('meeting')) {
      reply += '\n\nI will review your meeting request and get back to you shortly.';
    } else if (email.snippet.includes('inquiry')) {
      reply += '\n\nThank you for your inquiry. I will address your question and respond within 24 hours.';
    } else {
      reply += '\n\nThank you for your email. I will review and respond accordingly.';
    }

    return reply;
  }

  /**
   * Get email insights and summary
   */
  async getEmailInsights(email: IEmail): Promise<{
    summary: string;
    keyPoints: string[];
    suggestedActions: string[];
    sentiment: 'positive' | 'negative' | 'neutral';
  }> {
    const content = `${email.subject} ${email.snippet}`;
    
    // Simple content analysis
    const keyPoints = this.extractKeyPoints(content);
    const sentiment = this.analyzeSentiment(content);
    const suggestedActions = this.suggestActions(email, content);

    return {
      summary: `Email from ${email.from} regarding ${email.subject}`,
      keyPoints,
      suggestedActions,
      sentiment
    };
  }

  /**
   * Extract key points from email content
   */
  private extractKeyPoints(content: string): string[] {
    const keyPoints: string[] = [];
    
    // Extract dates
    const dateMatches = content.match(/\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2}-\d{1,2}-\d{4}/g);
    if (dateMatches) {
      keyPoints.push(`Important dates: ${dateMatches.join(', ')}`);
    }

    // Extract action items
    const actionKeywords = ['please', 'need', 'request', 'require', 'should', 'must'];
    const sentences = content.split(/[.!?]+/);
    for (const sentence of sentences) {
      for (const keyword of actionKeywords) {
        if (sentence.toLowerCase().includes(keyword)) {
          keyPoints.push(`Action item: ${sentence.trim()}`);
          break;
        }
      }
    }

    return keyPoints;
  }

  /**
   * Analyze email sentiment
   */
  private analyzeSentiment(content: string): 'positive' | 'negative' | 'neutral' {
    const positiveWords = ['thank', 'great', 'good', 'excellent', 'appreciate', 'pleased'];
    const negativeWords = ['urgent', 'problem', 'issue', 'concern', 'disappointed', 'frustrated'];
    
    const lowerContent = content.toLowerCase();
    let positiveCount = 0;
    let negativeCount = 0;
    
    for (const word of positiveWords) {
      if (lowerContent.includes(word)) positiveCount++;
    }
    
    for (const word of negativeWords) {
      if (lowerContent.includes(word)) negativeCount++;
    }
    
    if (positiveCount > negativeCount) return 'positive';
    if (negativeCount > positiveCount) return 'negative';
    return 'neutral';
  }

  /**
   * Suggest actions based on email content
   */
  private suggestActions(email: IEmail, content: string): string[] {
    const suggestions: string[] = [];
    
    if (content.includes('meeting')) {
      suggestions.push('Schedule a meeting');
    }
    
    if (content.includes('urgent') || content.includes('asap')) {
      suggestions.push('Respond immediately');
    }
    
    if (content.includes('question') || content.includes('inquiry')) {
      suggestions.push('Provide detailed response');
    }
    
    if (content.includes('forward') || content.includes('refer')) {
      suggestions.push('Forward to appropriate team member');
    }
    
    return suggestions;
  }
} 