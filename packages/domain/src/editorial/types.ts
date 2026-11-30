import type { ArticleStatus, CreationMethod, UserRole } from '@trendline/shared';

export interface EditorialActor {
  id: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface CreateArticleInput {
  title: string;
  subtitle?: string;
  slug?: string;
  summary: string;
  excerpt?: string;
  categoryId: string;
  celebrityIds?: string[];
  tags?: string[];
  isPremium?: boolean;
  isFeatured?: boolean;
  heroImageId?: string | null;
  inlineMediaIds?: string[];
  bodyJson?: Record<string, any>;
  sources?: Array<{
    title: string;
    url: string;
    publisher: string;
    publishedAt?: Date;
    notes?: string;
  }>;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  };
}

export interface UpdateDraftInput {
  title?: string;
  subtitle?: string;
  slug?: string;
  summary?: string;
  excerpt?: string;
  categoryId?: string;
  celebrityIds?: string[];
  tags?: string[];
  isPremium?: boolean;
  isFeatured?: boolean;
  heroImageId?: string | null;
  inlineMediaIds?: string[];
  bodyJson?: Record<string, any>;
  sources?: Array<{
    title: string;
    url: string;
    publisher: string;
    publishedAt?: Date;
    notes?: string;
  }>;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    canonicalUrl?: string;
  };
  changeNote?: string;
}

export interface ReviewChecklistInput {
  factualAccuracy?: boolean;
  sourceCredibility?: boolean;
  headlineAccuracy?: boolean;
  grammarReadability?: boolean;
  originality?: boolean;
  editorialTone?: boolean;
  sensitiveClaimsConfirmed?: boolean;
  copyrightClearance?: boolean;
  defamationPrivacyChecked?: boolean;
  seoReadiness?: boolean;
  sourcesVerified?: boolean;
  rightsClearedMedia?: boolean;
}

export interface ArticleListFilter {
  status?: ArticleStatus;
  categoryId?: string;
  authorId?: string;
  isPremium?: boolean;
  creationMethod?: CreationMethod;
  startDate?: Date;
  endDate?: Date;
  search?: string;
  mine?: boolean;
  page?: number;
  limit?: number;
  sort?: string;
}

export class ConcurrencyConflictError extends Error {
  public currentVersion: number;
  public expectedVersion: number;

  constructor(message: string, expectedVersion: number, currentVersion: number) {
    super(message);
    this.name = 'ConcurrencyConflictError';
    this.expectedVersion = expectedVersion;
    this.currentVersion = currentVersion;
  }
}

export class WorkflowTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WorkflowTransitionError';
  }
}

export class EditorialAuthorizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EditorialAuthorizationError';
  }
}
