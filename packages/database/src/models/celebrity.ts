import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICelebrity extends Document {
  name: string;
  slug: string;
  aliases: string[];
  bio?: string;
  primaryNiche: string;
  headshotMediaId?: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CelebritySchema = new Schema<ICelebrity>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    aliases: { type: [String], default: [] },
    bio: { type: String, maxlength: 1000 },
    primaryNiche: { type: String, default: 'General Entertainment' },
    headshotMediaId: { type: Schema.Types.ObjectId, ref: 'MediaAsset' },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
    collection: 'celebrities',
  },
);

CelebritySchema.index({ name: 'text', aliases: 'text' });

export const Celebrity: Model<ICelebrity> =
  mongoose.models.Celebrity || mongoose.model<ICelebrity>('Celebrity', CelebritySchema);
