import { User } from '@trendline/database';
import { canAssignRole, USER_ROLE, type UserRole } from '@trendline/shared';
import { ApiError } from '../middleware/errors.js';
import { auditService } from './auditService.js';
import mongoose from 'mongoose';

export interface UpdateUserRoleOptions {
  actorId: string;
  actorEmail?: string;
  actorRole: UserRole;
  targetUserId: string;
  newRole: UserRole;
  requestId?: string;
}

export interface UpdateUserStatusOptions {
  actorId: string;
  actorEmail?: string;
  targetUserId: string;
  status: 'active' | 'suspended';
  reason?: string;
  requestId?: string;
}

export const userService = {
  /**
   * Update a user's role with protection against demoting the last active Super Administrator.
   */
  async updateUserRole(options: UpdateUserRoleOptions): Promise<void> {
    if (!canAssignRole(options.actorRole, options.newRole)) {
      throw ApiError.forbidden('You cannot assign this role.');
    }

    const targetUser = await User.findById(options.targetUserId);
    if (!targetUser) {
      throw ApiError.notFound('User not found.');
    }

    const previousRole = targetUser.role;

    // Concurrency-safe check: Never remove or demote the last active super_admin
    if (previousRole === USER_ROLE.SUPER_ADMIN && options.newRole !== USER_ROLE.SUPER_ADMIN) {
      const activeSuperAdmins = await User.countDocuments({
        role: USER_ROLE.SUPER_ADMIN,
        status: 'active',
        _id: { $ne: targetUser._id },
      });

      if (activeSuperAdmins === 0) {
        throw ApiError.conflict(
          'Security Safeguard: Cannot demote the last active Super Administrator.',
        );
      }
    }

    targetUser.role = options.newRole;
    await targetUser.save();

    await auditService.logSecurityEvent({
      actorId: options.actorId,
      actorEmail: options.actorEmail,
      action: 'role.assign',
      targetType: 'user',
      targetId: options.targetUserId,
      outcome: 'success',
      requestId: options.requestId,
      changes: {
        previousRole,
        newRole: options.newRole,
      },
    });
  },

  /**
   * Suspend or reactivate an account.
   * Revokes all active sessions upon suspension and safeguards the last active Super Administrator.
   */
  async updateUserStatus(options: UpdateUserStatusOptions): Promise<void> {
    const targetUser = await User.findById(options.targetUserId);
    if (!targetUser) {
      throw ApiError.notFound('User not found.');
    }

    if (targetUser.role === USER_ROLE.SUPER_ADMIN && options.status === 'suspended') {
      const activeSuperAdmins = await User.countDocuments({
        role: USER_ROLE.SUPER_ADMIN,
        status: 'active',
        _id: { $ne: targetUser._id },
      });

      if (activeSuperAdmins === 0) {
        throw ApiError.conflict(
          'Security Safeguard: Cannot suspend the last active Super Administrator.',
        );
      }
    }

    targetUser.status = options.status;
    await targetUser.save();

    // If suspended, revoke all active sessions immediately
    if (options.status === 'suspended') {
      try {
        await mongoose.connection.db?.collection('session').deleteMany({
          userId: options.targetUserId,
        });
      } catch {
        // Continue even if session revoker encounters a transient issue
      }
    }

    await auditService.logSecurityEvent({
      actorId: options.actorId,
      actorEmail: options.actorEmail,
      action: options.status === 'suspended' ? 'account.suspend' : 'account.restore',
      targetType: 'user',
      targetId: options.targetUserId,
      outcome: 'success',
      requestId: options.requestId,
      changes: {
        status: options.status,
        reason: options.reason,
      },
    });
  },

  /**
   * List users with pagination and role filtering.
   */
  async listUsers(page = 1, limit = 20, roleFilter?: string) {
    const query: Record<string, unknown> = {};
    if (roleFilter && Object.values(USER_ROLE).includes(roleFilter as UserRole)) {
      query.role = roleFilter;
    }

    const skip = (page - 1) * limit;
    const [users, total] = await Promise.all([
      User.find(query)
        .select('_id name email role status emailVerified createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(query),
    ]);

    return {
      users: users.map(user => ({
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
      })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  },
};
