import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IBookmark extends Document {
  userId: string;
  articleId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const BookmarkSchema = new Schema<IBookmark>(
  {
    userId: { type: String, required: true, index: true },
    articleId: { type: Schema.Types.ObjectId, ref: 'Article', required: true, index: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    collection: 'bookmarks',
  },
);

// Compound uniqueness: user can bookmark an article once
BookmarkSchema.index({ userId: 1, articleId: 1 }, { unique: true });
BookmarkSchema.index({ userId: 1, createdAt: -1 });

export const Bookmark: Model<IBookmark> =
  mongoose.models.Bookmark || mongoose.model<IBookmark>('Bookmark', BookmarkSchema);
