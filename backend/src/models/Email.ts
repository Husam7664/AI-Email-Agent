import mongoose, { Document, Schema } from 'mongoose';

export interface IEmail extends Document {
  userId: mongoose.Types.ObjectId;
  messageId: string;
  provider: 'gmail' | 'outlook';
  threadId?: string;
  subject: string;
  from: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  body: string;
  bodyHtml?: string;
  snippet: string;
  receivedAt: Date;
  isRead: boolean;
  labels?: string[];
  attachments?: Array<{
    filename: string;
    contentType: string;
    size: number;
    attachmentId?: string;
  }>;
  metadata: {
    [key: string]: any;
  };
  createdAt: Date;
  updatedAt: Date;
}

const EmailSchema = new Schema<IEmail>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  messageId: {
    type: String,
    required: true
  },
  provider: {
    type: String,
    required: true,
    enum: ['gmail', 'outlook']
  },
  threadId: {
    type: String,
    required: false
  },
  subject: {
    type: String,
    required: true,
    trim: true
  },
  from: {
    type: String,
    required: true,
    trim: true
  },
  to: [{
    type: String,
    required: true,
    trim: true
  }],
  cc: [{
    type: String,
    trim: true
  }],
  bcc: [{
    type: String,
    trim: true
  }],
  body: {
    type: String,
    required: true
  },
  bodyHtml: {
    type: String,
    required: false
  },
  snippet: {
    type: String,
    required: true,
    maxlength: 500
  },
  receivedAt: {
    type: Date,
    required: true
  },
  isRead: {
    type: Boolean,
    default: false
  },
  labels: [{
    type: String,
    trim: true
  }],
  attachments: [{
    filename: {
      type: String,
      required: true
    },
    contentType: {
      type: String,
      required: true
    },
    size: {
      type: Number,
      required: true
    },
    attachmentId: {
      type: String,
      required: false
    }
  }],
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
EmailSchema.index({ userId: 1, receivedAt: -1 });
EmailSchema.index({ userId: 1, provider: 1 });
EmailSchema.index({ messageId: 1, provider: 1 }, { unique: true });
EmailSchema.index({ receivedAt: -1 });

export const Email = mongoose.model<IEmail>('Email', EmailSchema); 