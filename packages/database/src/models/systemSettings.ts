import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISystemSettings extends Document {
  key: string; // Singleton "default"
  brandName: string;
  tagline: string;
  domain: string;
  logoUrl?: string;
  primaryColor: string;
  adsEnabled: boolean;
  subscriptionsEnabled: boolean;
  aiArticlePrompt?: string;
  updatedBy?: string;
  updatedAt: Date;
}

const SystemSettingsSchema = new Schema<ISystemSettings>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    brandName: { type: String, default: 'Trendline' },
    tagline: { type: String, default: "Stay Ahead of What's Trending." },
    domain: { type: String, default: 'trendline.news' },
    logoUrl: { type: String },
    primaryColor: { type: String, default: '#E11D48' },
    adsEnabled: { type: Boolean, default: false },
    subscriptionsEnabled: { type: Boolean, default: false },
    aiArticlePrompt: { type: String },
    updatedBy: { type: String },
  },
  {
    timestamps: true,
    collection: 'system_settings',
  },
);

export const SystemSettings: Model<ISystemSettings> =
  mongoose.models.SystemSettings ||
  mongoose.model<ISystemSettings>('SystemSettings', SystemSettingsSchema);
