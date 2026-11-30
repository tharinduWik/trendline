import mongoose, { Schema, Document, Model } from 'mongoose';
import {
  SUBSCRIPTION_PLAN,
  type SubscriptionPlan,
  SUBSCRIPTION_STATUS,
  type SubscriptionStatus,
} from '@trendline/shared';

export interface ISubscriptionPlan extends Document {
  planId: SubscriptionPlan;
  name: string;
  priceCents: number;
  billingInterval: 'month' | 'year';
  features: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionPlanSchema = new Schema<ISubscriptionPlan>(
  {
    planId: {
      type: String,
      enum: Object.values(SUBSCRIPTION_PLAN),
      required: true,
      unique: true,
      index: true,
    },
    name: { type: String, required: true },
    priceCents: { type: Number, required: true },
    billingInterval: { type: String, enum: ['month', 'year'], required: true },
    features: { type: [String], default: [] },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'subscription_plans',
  },
);

export const SubscriptionPlanModel: Model<ISubscriptionPlan> =
  mongoose.models.SubscriptionPlan ||
  mongoose.model<ISubscriptionPlan>('SubscriptionPlan', SubscriptionPlanSchema);
export { SubscriptionPlanModel as SubscriptionPlan };

export interface ISubscription extends Document {
  userId: string; // Ref Better Auth user id
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  isSimulated: boolean;
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  canceledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const SubscriptionSchema = new Schema<ISubscription>(
  {
    userId: { type: String, required: true, unique: true, index: true },
    plan: {
      type: String,
      enum: Object.values(SUBSCRIPTION_PLAN),
      default: SUBSCRIPTION_PLAN.FREE,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(SUBSCRIPTION_STATUS),
      default: SUBSCRIPTION_STATUS.ACTIVE,
      required: true,
      index: true,
    },
    isSimulated: { type: Boolean, default: true },
    currentPeriodStart: { type: Date, default: Date.now },
    currentPeriodEnd: { type: Date, required: true },
    canceledAt: { type: Date },
  },
  {
    timestamps: true,
    collection: 'subscriptions',
  },
);

SubscriptionSchema.index({ status: 1, currentPeriodEnd: 1 });

export const Subscription: Model<ISubscription> =
  mongoose.models.Subscription || mongoose.model<ISubscription>('Subscription', SubscriptionSchema);
