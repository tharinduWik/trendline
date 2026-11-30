import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IAutomationSettings extends Document {
  key: string; // Singleton key "default"
  discoveryEnabled: boolean;
  discoveryCron: string;
  discoveryTimezone: string;
  maxArticlesPerDay: number;
  trendProvider: 'mock' | 'real';
  rssFeeds: {
    name: string;
    url: string;
    enabled: boolean;
  }[];
  aiProvider: 'mock' | 'anthropic';
  aiModel: string;
  dailyLimitMicroUsd: number;
  monthlyLimitMicroUsd: number;
  autoDraftEnabled: boolean;
  updatedBy?: string;
  updatedAt: Date;
}

const AutomationSettingsSchema = new Schema<IAutomationSettings>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    discoveryEnabled: { type: Boolean, default: false },
    discoveryCron: { type: String, default: '0 8 * * *' },
    discoveryTimezone: { type: String, default: 'America/New_York' },
    maxArticlesPerDay: { type: Number, default: 10 },
    trendProvider: { type: String, enum: ['mock', 'real'], default: 'mock' },
    rssFeeds: [
      {
        name: { type: String, required: true },
        url: { type: String, required: true },
        enabled: { type: Boolean, default: true },
      },
    ],
    aiProvider: { type: String, enum: ['mock', 'anthropic'], default: 'mock' },
    aiModel: { type: String, default: 'claude-3-5-sonnet-latest' },
    dailyLimitMicroUsd: { type: Number, default: 5_000_000 }, // $5.00 default cap
    monthlyLimitMicroUsd: { type: Number, default: 100_000_000 }, // $100.00 default cap
    autoDraftEnabled: { type: Boolean, default: false },
    updatedBy: { type: String },
  },
  {
    timestamps: true,
    collection: 'automation_settings',
  },
);

export const AutomationSettings: Model<IAutomationSettings> =
  mongoose.models.AutomationSettings ||
  mongoose.model<IAutomationSettings>('AutomationSettings', AutomationSettingsSchema);
