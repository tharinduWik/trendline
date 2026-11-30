import mongoose from 'mongoose';
import { Article, ArticlePresentation, ArticleVersion } from '@trendline/database';

export interface ArticlePresentationInput {
  homepageVisible: boolean;
  featureRank?: number;
  breakingRank?: number;
  trendingRank?: number;
  relatedArticleIds?: string[];
}

export class ArticlePresentationService {
  public async list() {
    return ArticlePresentation.find()
      .sort({ featureRank: 1, breakingRank: 1, trendingRank: 1, updatedAt: -1 })
      .select('-__v')
      .lean();
  }

  public async update(articleId: string, input: ArticlePresentationInput, actorId: string) {
    if (!mongoose.Types.ObjectId.isValid(articleId)) throw new Error('Invalid article identifier.');
    const article = await Article.findOne({
      _id: articleId,
      status: 'PUBLISHED',
      publishedVersion: { $type: 'number' },
    })
      .select('publishedVersion')
      .lean();
    if (!article?.publishedVersion) throw new Error('Only published articles can be presented.');
    const snapshotExists = await ArticleVersion.exists({
      articleId: article._id,
      versionNumber: article.publishedVersion,
    });
    if (!snapshotExists) throw new Error('Published article snapshot not found.');

    const requestedRelated = [...new Set(input.relatedArticleIds || [])]
      .filter(id => id !== articleId && mongoose.Types.ObjectId.isValid(id))
      .slice(0, 8);
    const eligibleRelated = await Article.find({
      _id: { $in: requestedRelated },
      status: 'PUBLISHED',
      publishedVersion: { $type: 'number' },
    })
      .select('_id')
      .lean();

    return ArticlePresentation.findOneAndUpdate(
      { articleId: article._id },
      {
        $set: {
          homepageVisible: input.homepageVisible,
          featureRank: input.featureRank,
          breakingRank: input.breakingRank,
          trendingRank: input.trendingRank,
          relatedArticleIds: eligibleRelated.map(item => item._id),
          updatedBy: actorId,
        },
        $unset: {
          ...(input.featureRank === undefined ? { featureRank: 1 } : {}),
          ...(input.breakingRank === undefined ? { breakingRank: 1 } : {}),
          ...(input.trendingRank === undefined ? { trendingRank: 1 } : {}),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    ).lean();
  }
}

export const articlePresentationService = new ArticlePresentationService();
