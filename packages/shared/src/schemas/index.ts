import { z } from 'zod';
import {
  ARTICLE_STATUS,
  CREATION_METHOD,
  USER_ROLE,
  SUBSCRIPTION_PLAN,
} from '../constants/index.js';

export const ArticleStatusSchema = z.nativeEnum(ARTICLE_STATUS);
export const CreationMethodSchema = z.nativeEnum(CREATION_METHOD);
export const UserRoleSchema = z.nativeEnum(USER_ROLE);
export const SubscriptionPlanSchema = z.nativeEnum(SUBSCRIPTION_PLAN);

export const PaginationQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(12),
});

export const AdminPaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  sort: z.string().optional().default('-createdAt'),
  q: z.string().optional(),
});
