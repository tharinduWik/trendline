export interface DiscoveredTopicCandidate {
  id?: string;
  title: string;
  clusterKey: string;
  category: string;
  sourceType: 'google_trends_us' | 'rss' | 'mock' | 'manual';
  sourceName: string;
  sourceUrl: string;
  snippet: string;
  supportingSources: Array<{
    title: string;
    url: string;
    publisher: string;
  }>;
  trafficScore: number;
  editorialOpportunityScore: number;
  duplicateWarning?: string | null;
  discoveredAt: Date;
  status: 'new' | 'draft_created' | 'dismissed';
}

export interface RssFeedConfig {
  name: string;
  url: string;
  defaultCategory: string;
  type: 'google_trends_us' | 'rss';
}

export const APPROVED_RSS_FEEDS: RssFeedConfig[] = [
  {
    name: 'Google Trends US',
    url: 'https://trends.google.com/trending/rss?geo=US',
    defaultCategory: 'Trending News',
    type: 'google_trends_us',
  },
  {
    name: 'Variety',
    url: 'https://variety.com/feed/',
    defaultCategory: 'Hollywood',
    type: 'rss',
  },
  {
    name: 'Deadline',
    url: 'https://deadline.com/feed/',
    defaultCategory: 'Movies',
    type: 'rss',
  },
  {
    name: 'Billboard',
    url: 'https://www.billboard.com/feed/',
    defaultCategory: 'Music',
    type: 'rss',
  },
  {
    name: 'The Hollywood Reporter',
    url: 'https://www.hollywoodreporter.com/feed/',
    defaultCategory: 'Celebrity News',
    type: 'rss',
  },
];
