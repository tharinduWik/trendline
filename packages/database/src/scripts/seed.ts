import { connectDatabase, disconnectDatabase } from '../connection.js';
import { syncDatabaseIndexes } from '../indexes.js';
import {
  Category,
  SubscriptionPlan,
  SystemSettings,
  AutomationSettings,
  AiBudget,
} from '../models/index.js';

export interface SeedOptions {
  silent?: boolean;
}

export async function seedDatabase(options: SeedOptions = {}): Promise<void> {
  const log = (msg: string) => {
    if (!options.silent) {
      console.log(`[SEED] ${msg}`);
    }
  };

  log('Starting idempotent reference data seed...');

  // 1. Categories
  const standardCategories = [
    {
      name: 'Celebrity News',
      slug: 'celebrity-news',
      description: 'Breaking updates, stories, and scoops from Hollywood and beyond.',
      displayOrder: 1,
      isActive: true,
      seo: {
        metaTitle: 'Celebrity News & Entertainment Gossip | Trendline',
        metaDescription: 'Stay ahead of breaking celebrity news, gossip, and Hollywood updates.',
      },
    },
    {
      name: 'Pop Culture',
      slug: 'pop-culture',
      description: 'Internet culture, viral moments, fandoms, and trends.',
      displayOrder: 2,
      isActive: true,
      seo: {
        metaTitle: 'Pop Culture & Viral Trends | Trendline',
        metaDescription: 'Explore trending pop culture news, memes, and social media buzz.',
      },
    },
    {
      name: 'Movies & TV',
      slug: 'movies-tv',
      description: 'Film reviews, streaming releases, television series, and casting updates.',
      displayOrder: 3,
      isActive: true,
      seo: {
        metaTitle: 'Movies & TV News, Reviews & Castings | Trendline',
        metaDescription:
          'Catch up on movie trailers, box office, television show spoilers, and reviews.',
      },
    },
    {
      name: 'Music',
      slug: 'music',
      description: 'Album drops, music charts, concerts, festivals, and artist news.',
      displayOrder: 4,
      isActive: true,
      seo: {
        metaTitle: 'Music News, Album Releases & Artist Spotlights | Trendline',
        metaDescription:
          'Discover the latest singles, album debuts, concert tours, and artist interviews.',
      },
    },
    {
      name: 'Style & Beauty',
      slug: 'style-beauty',
      description: 'Red carpet looks, celebrity fashion, beauty trends, and designer profiles.',
      displayOrder: 5,
      isActive: true,
      seo: {
        metaTitle: 'Celebrity Style, Red Carpet Fashion & Beauty Trends | Trendline',
        metaDescription:
          'Get inside celebrity closets, red carpet glam, and seasonal fashion highlights.',
      },
    },
    {
      name: 'Awards & Events',
      slug: 'awards-events',
      description: 'Oscars, Grammys, Met Gala, Emmys, and major entertainment galas.',
      displayOrder: 6,
      isActive: true,
      seo: {
        metaTitle: 'Awards Season & Entertainment Events Coverage | Trendline',
        metaDescription:
          'Full coverage of the Oscars, Grammys, Emmys, Met Gala, and red carpet highlights.',
      },
    },
  ];

  for (const cat of standardCategories) {
    await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $set: cat },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  log(`Synced ${standardCategories.length} standard categories.`);

  // 2. Subscription Plans
  const subscriptionPlans = [
    {
      planId: 'free',
      name: 'Free Reader',
      description: 'Standard access to daily trending news and public articles.',
      priceCents: 0,
      billingInterval: 'month',
      features: ['Daily breaking news', 'Standard ad-supported reading', 'Public comments'],
      isActive: true,
    },
    {
      planId: 'plus_monthly',
      name: 'Trendline Plus Monthly',
      description: 'Ad-free reading experience, exclusive deep-dives, and early access.',
      priceCents: 499, // $4.99 / mo
      billingInterval: 'month',
      features: [
        'Ad-free reading experience',
        'Exclusive premium investigative pieces',
        'Unlimited bookmarks and reading history',
        'Early access to weekly editorial specials',
      ],
      isActive: true,
    },
    {
      planId: 'plus_annual',
      name: 'Trendline Plus Annual',
      description: 'All Plus features with 2 months free per year.',
      priceCents: 4990, // $49.90 / yr
      billingInterval: 'year',
      features: [
        'Everything in Plus Monthly',
        'Two months free ($10 discount)',
        'Exclusive VIP newsletter briefing',
      ],
      isActive: true,
    },
  ];

  for (const plan of subscriptionPlans) {
    await SubscriptionPlan.findOneAndUpdate(
      { planId: plan.planId },
      { $set: plan },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  log(`Synced ${subscriptionPlans.length} subscription plans.`);

  // 3. Default System Settings (Singleton)
  const defaultSystemSettings = {
    siteName: 'Trendline',
    tagline: "Stay Ahead of What's Trending",
    contactEmail: 'contact@trendline.news',
    editorialEmail: 'editorial@trendline.news',
    maintenanceMode: false,
    aiFeaturesEnabled: false,
    socialLinks: {
      twitter: 'https://twitter.com/trendlinenews',
      instagram: 'https://instagram.com/trendlinenews',
      facebook: 'https://facebook.com/trendlinenews',
    },
    footerNotice: '© 2026 Trendline. All rights reserved. Premium Entertainment News.',
  };

  await SystemSettings.findOneAndUpdate(
    {},
    { $setOnInsert: defaultSystemSettings },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  log('Synced default system settings.');

  // 4. Default Automation Settings (Singleton)
  const defaultAutomationSettings = {
    enabled: false,
    minConfidenceScore: 80,
    dailyArticleCap: 10,
    rssFeeds: [
      {
        name: 'Variety Film & TV',
        url: 'https://variety.com/feed/',
        category: 'movies-tv',
        enabled: false,
      },
      {
        name: 'Billboard News',
        url: 'https://www.billboard.com/feed/',
        category: 'music',
        enabled: false,
      },
    ],
    topicKeywordsBlacklist: ['unverified rumour', 'confidential leak', 'explicit content'],
  };

  await AutomationSettings.findOneAndUpdate(
    {},
    { $setOnInsert: defaultAutomationSettings },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  log('Synced default automation settings.');

  // 5. Default Monthly AI Budget (Persistent atomic budget, spent = 0, reserved = 0)
  const now = new Date();
  const currentPeriodKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  await AiBudget.findOneAndUpdate(
    { periodType: 'monthly', periodKey: currentPeriodKey },
    {
      $setOnInsert: {
        periodType: 'monthly',
        periodKey: currentPeriodKey,
        spentMicroUsd: 0,
        reservedMicroUsd: 0,
        articlesGeneratedCount: 0,
        reservations: [],
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  log(`Synced AI budget for period ${currentPeriodKey}.`);

  log('Database reference data seeded successfully.');
}

// CLI runner if executed directly
const isDirectlyExecuted =
  process.argv[1] && (process.argv[1].endsWith('seed.ts') || process.argv[1].endsWith('seed.js'));

if (isDirectlyExecuted) {
  (async () => {
    try {
      console.log('[DB:INIT] Connecting to database...');
      await connectDatabase();
      console.log('[DB:INIT] Syncing indexes...');
      await syncDatabaseIndexes();
      console.log('[DB:INIT] Seeding reference data...');
      await seedDatabase();
      console.log('[DB:INIT] Done!');
      process.exit(0);
    } catch (err) {
      console.error('[DB:INIT] Error initializing database:', err);
      process.exit(1);
    } finally {
      await disconnectDatabase().catch(() => {});
    }
  })();
}
