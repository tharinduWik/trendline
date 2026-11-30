import type { Request, Response, NextFunction } from 'express';
import { auth, type AuthUser, type AuthSession } from '../auth.js';
import {
  ROLE_PERMISSIONS,
  type Permission,
  USER_ROLE,
  type UserRole,
  SUBSCRIPTION_PLAN,
  type SubscriptionPlan,
} from '@trendline/shared';
import { Subscription, User } from '@trendline/database';
import { ApiError } from './errors.js';
import { fromNodeHeaders } from 'better-auth/node';

// Extend Express Request interface
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
      session?: AuthSession['session'];
      subscription?: {
        plan: SubscriptionPlan;
        isActive: boolean;
        isPremium: boolean;
        expiresAt?: Date;
      };
    }
  }
}

/**
 * Middleware: Requires a valid authenticated Better Auth session.
 * Rejects unauthenticated callers with 401 Unauthorized.
 * Rejects suspended accounts with 403 Forbidden.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      throw ApiError.unauthorized('Authentication required to access this resource.');
    }

    // Refresh role and status from database to guarantee immediate enforcement
    const dbUser = await User.findById(session.user.id).select('role status').lean();

    const role = (dbUser?.role as UserRole) || (session.user as any).role || USER_ROLE.READER;
    const status = dbUser?.status || (session.user as any).status || 'active';

    if (status === 'suspended') {
      throw ApiError.forbidden(
        'Your account has been suspended. Please contact editorial support.',
      );
    }

    req.user = {
      ...session.user,
      role,
      status,
      bio: (dbUser?.bio as string | undefined) || undefined,
    };
    req.session = session.session;

    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Middleware: Requires one of the specified roles.
 * Rejects insufficient privilege with 403 Forbidden.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required.'));
    }

    const userRole = req.user.role || USER_ROLE.READER;

    if (!allowedRoles.includes(userRole)) {
      return next(
        ApiError.forbidden(
          `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}. Your role: ${userRole}.`,
        ),
      );
    }

    next();
  };
}

/**
 * Middleware: Requires a specific granular permission defined in ROLE_PERMISSIONS.
 */
export function requirePermission(permission: Permission) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required.'));
    }

    const userRole = req.user.role || USER_ROLE.READER;
    const allowedPermissions = ROLE_PERMISSIONS[userRole] || [];

    if (!allowedPermissions.includes(permission)) {
      return next(
        ApiError.forbidden(
          `Access denied. You do not hold the required '${permission}' permission for this operation.`,
        ),
      );
    }

    next();
  };
}

/**
 * Middleware: Requires the caller to be the owner of the resource OR have elevated bypass permission.
 */
export function requireOwnership(
  getOwnerId: (req: Request) => Promise<string | null | undefined> | string | null | undefined,
  bypassPermission?: Permission,
) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw ApiError.unauthorized('Authentication required.');
      }

      const userRole = req.user.role || USER_ROLE.READER;

      // Super administrators and Administrators or callers holding bypass permission bypass ownership check
      if (userRole === USER_ROLE.SUPER_ADMIN || userRole === USER_ROLE.ADMIN) {
        return next();
      }

      if (bypassPermission) {
        const permissions = ROLE_PERMISSIONS[userRole] || [];
        if (permissions.includes(bypassPermission)) {
          return next();
        }
      }

      const ownerId = await getOwnerId(req);

      if (!ownerId || ownerId !== req.user.id) {
        throw ApiError.forbidden('You do not own this resource.');
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Middleware: Resolves subscription entitlement state for the authenticated or anonymous user.
 * Subscriptions are strictly decoupled from administrative roles.
 */
export async function resolveSubscription(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    if (!req.user) {
      req.subscription = {
        plan: SUBSCRIPTION_PLAN.FREE,
        isActive: false,
        isPremium: false,
      };
      return next();
    }

    const sub = await Subscription.findOne({ userId: req.user.id }).lean();
    const now = new Date();

    const isActive = Boolean(
      sub && sub.status === 'active' && new Date(sub.currentPeriodEnd) > now,
    );
    const isPremium = Boolean(isActive && sub && sub.plan !== SUBSCRIPTION_PLAN.FREE);

    req.subscription = {
      plan: (sub?.plan as SubscriptionPlan) || SUBSCRIPTION_PLAN.FREE,
      isActive,
      isPremium,
      expiresAt: sub?.currentPeriodEnd,
    };

    next();
  } catch (error) {
    next(error);
  }
}
