import mongoose from 'mongoose';
import {
  User,
  AuditLog,
  Category,
  Celebrity,
  Tag,
  Article,
  ArticleVersion,
  EditorialReview,
  MediaAsset,
  TrendingTopic,
  AutomationSettings,
  AiBudget,
  JobRun,
  ApiUsage,
  SystemSettings,
  Subscription,
  SubscriptionPlanModel,
  PaymentEvent,
  Bookmark,
  NewsletterSubscriber,
  ArticleMetrics,
  ArticlePresentation,
} from './models/index.js';

export interface IndexSyncResult {
  collection: string;
  indexes: string[];
  success: boolean;
  error?: string;
}

/**
 * Idempotently create and verify all indexes for Trendline collections.
 * Does not drop existing data or collections.
 */
export async function syncDatabaseIndexes(): Promise<IndexSyncResult[]> {
  const models: { name: string; model: mongoose.Model<any> }[] = [
    { name: 'user', model: User },
    { name: 'audit_logs', model: AuditLog },
    { name: 'categories', model: Category },
    { name: 'celebrities', model: Celebrity },
    { name: 'tags', model: Tag },
    { name: 'articles', model: Article },
    { name: 'article_versions', model: ArticleVersion },
    { name: 'editorial_reviews', model: EditorialReview },
    { name: 'media_assets', model: MediaAsset },
    { name: 'trending_topics', model: TrendingTopic },
    { name: 'automation_settings', model: AutomationSettings },
    { name: 'ai_budgets', model: AiBudget },
    { name: 'job_runs', model: JobRun },
    { name: 'api_usage', model: ApiUsage },
    { name: 'system_settings', model: SystemSettings },
    { name: 'subscriptions', model: Subscription },
    { name: 'subscription_plans', model: SubscriptionPlanModel },
    { name: 'payment_events', model: PaymentEvent },
    { name: 'bookmarks', model: Bookmark },
    { name: 'newsletter_subscribers', model: NewsletterSubscriber },
    { name: 'article_metrics', model: ArticleMetrics },
    { name: 'article_presentations', model: ArticlePresentation },
  ];

  const results: IndexSyncResult[] = [];

  for (const { name, model } of models) {
    try {
      await model.createIndexes();
      const rawIndexes = await model.collection.indexes();
      const indexNames = rawIndexes.map(idx => idx.name || Object.keys(idx.key).join('_'));
      results.push({
        collection: name,
        indexes: indexNames,
        success: true,
      });
    } catch (error) {
      results.push({
        collection: name,
        indexes: [],
        success: false,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return results;
}
