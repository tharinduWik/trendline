export const APP_DEFAULTS = {
  BRAND_NAME: 'Trendline',
  TAGLINE: "Stay Ahead of What's Trending.",
  PRIMARY_COLOR: '#0A0A0A',
  TIMEZONE: 'America/New_York',
  PORT_WEB: 3000,
  PORT_API: 4000,
  API_V1_PREFIX: '/api/v1',
  CURRENCY: 'USD',
  MICRO_USD_FACTOR: 1_000_000,
} as const;

export const ARTICLE_STATUS = {
  DISCOVERED: 'DISCOVERED',
  RESEARCHING: 'RESEARCHING',
  DRAFT: 'DRAFT',
  PENDING_REVIEW: 'PENDING_REVIEW',
  CHANGES_REQUIRED: 'CHANGES_REQUIRED',
  APPROVED: 'APPROVED',
  SCHEDULED: 'SCHEDULED',
  PUBLISHED: 'PUBLISHED',
  REJECTED: 'REJECTED',
  ARCHIVED: 'ARCHIVED',
} as const;

export type ArticleStatus = (typeof ARTICLE_STATUS)[keyof typeof ARTICLE_STATUS];

export const CREATION_METHOD = {
  MANUAL: 'MANUAL',
  AI_ASSISTED: 'AI_ASSISTED',
  AUTOMATED: 'AUTOMATED',
} as const;

export type CreationMethod = (typeof CREATION_METHOD)[keyof typeof CREATION_METHOD];

export const USER_ROLE = {
  READER: 'reader',
  WRITER: 'writer',
  EDITOR: 'editor',
  ADMIN: 'admin',
  SUPER_ADMIN: 'super_admin',
} as const;

export type UserRole = (typeof USER_ROLE)[keyof typeof USER_ROLE];

export const PERMISSIONS = {
  ARTICLE_CREATE: 'article:create',
  ARTICLE_EDIT_OWN: 'article:edit_own',
  ARTICLE_EDIT_ALL: 'article:edit_all',
  ARTICLE_SUBMIT: 'article:submit',
  ARTICLE_REVIEW: 'article:review',
  ARTICLE_APPROVE: 'article:approve',
  ARTICLE_PUBLISH: 'article:publish',
  ARTICLE_UNPUBLISH: 'article:unpublish',
  MEDIA_MANAGE: 'media:manage',
  MEDIA_VERIFY: 'media:verify',
  MEDIA_REVOKE: 'media:revoke',
  TAXONOMY_MANAGE: 'taxonomy:manage',
  USER_READ: 'user:read',
  USER_MANAGE: 'user:manage',
  ROLE_ASSIGN: 'role:assign',
  AUTOMATION_MANAGE: 'automation:manage',
  SUBSCRIPTION_MANAGE: 'subscription:manage',
  AUDIT_READ: 'audit:read',
  SYSTEM_MANAGE: 'system:manage',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  [USER_ROLE.READER]: [],
  [USER_ROLE.WRITER]: [
    PERMISSIONS.ARTICLE_CREATE,
    PERMISSIONS.ARTICLE_EDIT_OWN,
    PERMISSIONS.ARTICLE_SUBMIT,
    PERMISSIONS.MEDIA_MANAGE,
  ],
  [USER_ROLE.EDITOR]: [
    PERMISSIONS.ARTICLE_CREATE,
    PERMISSIONS.ARTICLE_EDIT_OWN,
    PERMISSIONS.ARTICLE_EDIT_ALL,
    PERMISSIONS.ARTICLE_SUBMIT,
    PERMISSIONS.ARTICLE_REVIEW,
    PERMISSIONS.ARTICLE_APPROVE,
    PERMISSIONS.ARTICLE_PUBLISH,
    PERMISSIONS.ARTICLE_UNPUBLISH,
    PERMISSIONS.MEDIA_MANAGE,
    PERMISSIONS.MEDIA_VERIFY,
    PERMISSIONS.TAXONOMY_MANAGE,
  ],
  [USER_ROLE.ADMIN]: [
    PERMISSIONS.ARTICLE_CREATE,
    PERMISSIONS.ARTICLE_EDIT_OWN,
    PERMISSIONS.ARTICLE_EDIT_ALL,
    PERMISSIONS.ARTICLE_SUBMIT,
    PERMISSIONS.ARTICLE_REVIEW,
    PERMISSIONS.ARTICLE_APPROVE,
    PERMISSIONS.ARTICLE_PUBLISH,
    PERMISSIONS.ARTICLE_UNPUBLISH,
    PERMISSIONS.MEDIA_MANAGE,
    PERMISSIONS.MEDIA_VERIFY,
    PERMISSIONS.MEDIA_REVOKE,
    PERMISSIONS.TAXONOMY_MANAGE,
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_MANAGE,
    PERMISSIONS.ROLE_ASSIGN,
    PERMISSIONS.AUTOMATION_MANAGE,
    PERMISSIONS.SUBSCRIPTION_MANAGE,
    PERMISSIONS.AUDIT_READ,
  ],
  [USER_ROLE.SUPER_ADMIN]: [
    PERMISSIONS.ARTICLE_CREATE,
    PERMISSIONS.ARTICLE_EDIT_OWN,
    PERMISSIONS.ARTICLE_EDIT_ALL,
    PERMISSIONS.ARTICLE_SUBMIT,
    PERMISSIONS.ARTICLE_REVIEW,
    PERMISSIONS.ARTICLE_APPROVE,
    PERMISSIONS.ARTICLE_PUBLISH,
    PERMISSIONS.ARTICLE_UNPUBLISH,
    PERMISSIONS.MEDIA_MANAGE,
    PERMISSIONS.MEDIA_VERIFY,
    PERMISSIONS.MEDIA_REVOKE,
    PERMISSIONS.TAXONOMY_MANAGE,
    PERMISSIONS.USER_READ,
    PERMISSIONS.USER_MANAGE,
    PERMISSIONS.ROLE_ASSIGN,
    PERMISSIONS.AUTOMATION_MANAGE,
    PERMISSIONS.SUBSCRIPTION_MANAGE,
    PERMISSIONS.AUDIT_READ,
    PERMISSIONS.SYSTEM_MANAGE,
  ],
} as const;

export function getRolePermissions(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role] || [];
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  const perms = getRolePermissions(role);
  return perms.includes(permission);
}

export function canAssignRole(assignerRole: UserRole, targetRole: UserRole): boolean {
  if (assignerRole === USER_ROLE.SUPER_ADMIN) {
    return true;
  }
  if (assignerRole === USER_ROLE.ADMIN) {
    return (
      targetRole === USER_ROLE.READER ||
      targetRole === USER_ROLE.WRITER ||
      targetRole === USER_ROLE.EDITOR
    );
  }
  return false;
}

export const SUBSCRIPTION_STATUS = {
  ACTIVE: 'active',
  EXPIRED: 'expired',
  CANCELED: 'canceled',
  SUSPENDED: 'suspended',
} as const;

export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUS)[keyof typeof SUBSCRIPTION_STATUS];

export const SUBSCRIPTION_PLAN = {
  FREE: 'free',
  PLUS_MONTHLY: 'plus_monthly',
  PLUS_ANNUAL: 'plus_annual',
} as const;

export type SubscriptionPlan = (typeof SUBSCRIPTION_PLAN)[keyof typeof SUBSCRIPTION_PLAN];

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  PREMIUM_REQUIRED: 'PREMIUM_REQUIRED',
  RATE_LIMITED: 'RATE_LIMITED',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
