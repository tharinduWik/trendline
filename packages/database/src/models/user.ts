import mongoose, { Schema, Document, Model } from 'mongoose';
import { USER_ROLE, type UserRole } from '@trendline/shared';

export interface IUser extends Document {
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string;
  role: UserRole;
  status: 'active' | 'suspended';
  bio?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    emailVerified: { type: Boolean, default: false },
    image: { type: String },
    role: {
      type: String,
      enum: Object.values(USER_ROLE),
      default: USER_ROLE.READER,
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
      index: true,
    },
    bio: { type: String, maxlength: 500 },
  },
  {
    timestamps: true,
    collection: 'user', // Aligns directly with Better Auth MongoDB collection
  },
);

UserSchema.index({ role: 1, status: 1 });
UserSchema.index({ createdAt: -1 });

UserSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete (ret as unknown as Record<string, unknown>).__v;
    return ret;
  },
});

export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
