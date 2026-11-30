import crypto from 'node:crypto';
import mongoose, { Schema, Document, Model } from 'mongoose';

export interface INewsletterSubscriber extends Document {
  email: string;
  status: 'subscribed' | 'unsubscribed';
  subscribedAt: Date;
  unsubscribedAt?: Date;
  consentAt: Date;
  source: string;
  unsubscribeTokenHash: string;
  createdAt: Date;
  updatedAt: Date;
}

const NewsletterSubscriberSchema = new Schema<INewsletterSubscriber>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['subscribed', 'unsubscribed'],
      default: 'subscribed',
      index: true,
    },
    subscribedAt: { type: Date, default: Date.now },
    unsubscribedAt: { type: Date },
    consentAt: { type: Date, required: true, default: Date.now },
    source: { type: String, default: 'public_website' },
    unsubscribeTokenHash: {
      type: String,
      required: true,
      default: () => crypto.createHash('sha256').update(crypto.randomBytes(32)).digest('hex'),
    },
  },
  {
    timestamps: true,
    collection: 'newsletter_subscribers',
  },
);

export const NewsletterSubscriber: Model<INewsletterSubscriber> =
  mongoose.models.NewsletterSubscriber ||
  mongoose.model<INewsletterSubscriber>('NewsletterSubscriber', NewsletterSubscriberSchema);
