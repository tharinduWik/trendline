import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IPaymentEvent extends Document {
  subscriptionId: mongoose.Types.ObjectId;
  userId: string;
  eventType: 'simulated_checkout' | 'simulated_renewal' | 'simulated_cancel';
  amountCents: number;
  currency: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const PaymentEventSchema = new Schema<IPaymentEvent>(
  {
    subscriptionId: {
      type: Schema.Types.ObjectId,
      ref: 'Subscription',
      required: true,
      index: true,
    },
    userId: { type: String, required: true, index: true },
    eventType: {
      type: String,
      enum: ['simulated_checkout', 'simulated_renewal', 'simulated_cancel'],
      required: true,
    },
    amountCents: { type: Number, required: true },
    currency: { type: String, default: 'USD' },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'payment_events',
  },
);

PaymentEventSchema.index({ subscriptionId: 1, createdAt: -1 });
// 180-day TTL index on BSON Date
PaymentEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 180 * 24 * 60 * 60 });

export const PaymentEvent: Model<IPaymentEvent> =
  mongoose.models.PaymentEvent || mongoose.model<IPaymentEvent>('PaymentEvent', PaymentEventSchema);
