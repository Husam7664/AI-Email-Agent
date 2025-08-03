import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  email: string;
  name: string;
  provider: 'gmail' | 'outlook';
  accessToken: string;
  refreshToken: string;
  tokenExpiry: Date;
  historyId?: string; // For Gmail sync
  lastSync?: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  provider: {
    type: String,
    required: true,
    enum: ['gmail', 'outlook']
  },
  accessToken: {
    type: String,
    required: true
  },
  refreshToken: {
    type: String,
    required: true
  },
  tokenExpiry: {
    type: Date,
    required: true
  },
  historyId: {
    type: String,
    required: false // Only for Gmail
  },
  lastSync: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index for efficient queries
UserSchema.index({ email: 1, provider: 1 });
UserSchema.index({ provider: 1, isActive: 1 });

export const User = mongoose.model<IUser>('User', UserSchema); 