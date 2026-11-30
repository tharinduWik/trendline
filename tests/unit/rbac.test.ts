import { describe, it, expect } from 'vitest';
import {
  USER_ROLE,
  ROLE_PERMISSIONS,
  hasPermission,
  getRolePermissions,
  canAssignRole,
  type UserRole,
  type Permission,
} from '@trendline/shared';

describe('RBAC & Permissions Matrix', () => {
  it('correctly retrieves permissions assigned to roles', () => {
    const readerPerms = getRolePermissions(USER_ROLE.READER);
    expect(readerPerms).toEqual([]);

    const writerPerms = getRolePermissions(USER_ROLE.WRITER);
    expect(writerPerms).toContain('article:create');
    expect(writerPerms).toContain('article:edit_own');
    expect(writerPerms).toContain('media:manage');
    expect(writerPerms).not.toContain('article:publish');
    expect(writerPerms).not.toContain('user:manage');

    const editorPerms = getRolePermissions(USER_ROLE.EDITOR);
    expect(editorPerms).toContain('article:publish');
    expect(editorPerms).toContain('article:review');
    expect(editorPerms).toContain('media:manage');
    expect(editorPerms).not.toContain('user:manage');
    expect(editorPerms).not.toContain('system:manage');

    const adminPerms = getRolePermissions(USER_ROLE.ADMIN);
    expect(adminPerms).toContain('user:manage');
    expect(adminPerms).toContain('role:assign');
    expect(adminPerms).toContain('audit:read');
    expect(adminPerms).not.toContain('system:manage');

    const superAdminPerms = getRolePermissions(USER_ROLE.SUPER_ADMIN);
    expect(superAdminPerms).toContain('system:manage');
    expect(superAdminPerms).toContain('user:manage');
  });

  it('evaluates hasPermission correctly', () => {
    expect(hasPermission(USER_ROLE.READER, 'article:create')).toBe(false);

    expect(hasPermission(USER_ROLE.WRITER, 'article:create')).toBe(true);
    expect(hasPermission(USER_ROLE.WRITER, 'article:publish')).toBe(false);

    expect(hasPermission(USER_ROLE.EDITOR, 'article:publish')).toBe(true);
    expect(hasPermission(USER_ROLE.EDITOR, 'system:manage')).toBe(false);

    expect(hasPermission(USER_ROLE.ADMIN, 'user:manage')).toBe(true);
    expect(hasPermission(USER_ROLE.ADMIN, 'system:manage')).toBe(false);

    expect(hasPermission(USER_ROLE.SUPER_ADMIN, 'system:manage')).toBe(true);
  });

  it('enforces role assignment hierarchy via canAssignRole', () => {
    // Readers cannot assign any role
    expect(canAssignRole(USER_ROLE.READER, USER_ROLE.READER)).toBe(false);
    expect(canAssignRole(USER_ROLE.READER, USER_ROLE.WRITER)).toBe(false);

    // Writers & Editors cannot assign roles
    expect(canAssignRole(USER_ROLE.WRITER, USER_ROLE.WRITER)).toBe(false);
    expect(canAssignRole(USER_ROLE.EDITOR, USER_ROLE.WRITER)).toBe(false);

    // Admins can assign reader, writer, editor, but NOT admin or super_admin
    expect(canAssignRole(USER_ROLE.ADMIN, USER_ROLE.READER)).toBe(true);
    expect(canAssignRole(USER_ROLE.ADMIN, USER_ROLE.WRITER)).toBe(true);
    expect(canAssignRole(USER_ROLE.ADMIN, USER_ROLE.EDITOR)).toBe(true);
    expect(canAssignRole(USER_ROLE.ADMIN, USER_ROLE.ADMIN)).toBe(false);
    expect(canAssignRole(USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN)).toBe(false);

    // Super Admin can assign all roles including admin and super_admin
    expect(canAssignRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.ADMIN)).toBe(true);
    expect(canAssignRole(USER_ROLE.SUPER_ADMIN, USER_ROLE.SUPER_ADMIN)).toBe(true);
  });
});
