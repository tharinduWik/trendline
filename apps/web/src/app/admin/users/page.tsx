'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Users,
  CheckCircle2,
  AlertCircle,
  Edit2,
  Search,
  UserPlus,
  X,
  Ban,
  RotateCcw,
} from 'lucide-react';

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  emailVerified: boolean;
  createdAt: string;
}

export default function UsersManagementPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [newRole, setNewRole] = useState<string>('writer');
  const [isUpdating, setIsUpdating] = useState(false);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [addAdminOpen, setAddAdminOpen] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/admin/users?limit=50');
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      setUsers(data.data || []);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch users');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleUpdateRole = async () => {
    if (!selectedUser) return;
    setIsUpdating(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`/api/v1/admin/users/${selectedUser.id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to update user role');

      setSuccess(`Role updated to ${newRole} for ${selectedUser.name}`);
      setSelectedUser(null);
      fetchUsers();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  const registeredCandidates = users.filter(user => {
    const query = adminSearch.trim().toLowerCase();
    return (
      user.status === 'active' &&
      user.role !== 'admin' &&
      user.role !== 'super_admin' &&
      (!query ||
        user.name.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query))
    );
  });

  const selectAdministrator = (user: UserItem) => {
    setSelectedUser(user);
    setNewRole('admin');
    setAddAdminOpen(false);
    setAdminSearch('');
  };

  const handleStatusChange = async (user: UserItem) => {
    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    if (
      nextStatus === 'suspended' &&
      !window.confirm(`Suspend ${user.name}? They will be signed out of all active sessions.`)
    ) {
      return;
    }
    setStatusUpdatingId(user.id);
    setError(null);
    setSuccess(null);
    try {
      const response = await fetch(`/api/v1/admin/users/${user.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      const payload = await response.json();
      if (!response.ok)
        throw new Error(payload.error?.message || 'Failed to update account status.');
      setSuccess(`${user.name}'s account is now ${nextStatus}.`);
      await fetchUsers();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update account status.');
    } finally {
      setStatusUpdatingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-zinc-950">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold font-serif tracking-tight text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-purple-400" />
                  Users & Roles Management
                </h1>
                <p className="text-xs text-zinc-400">
                  Grant editorial permissions and manage authentication accounts.
                </p>
              </div>
              <Button variant="crimson" size="sm" onClick={() => setAddAdminOpen(true)}>
                <UserPlus className="mr-1.5 h-4 w-4" /> Add administrator
              </Button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              {loading ? (
                <div className="p-8 text-center text-xs text-zinc-400">Loading accounts...</div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-950/50 text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                      <th className="py-3 px-4">Name</th>
                      <th className="py-3 px-4">Email Address</th>
                      <th className="py-3 px-4">Newsroom Role</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {users.map(u => (
                      <tr key={u.id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3 px-4 font-semibold text-white">{u.name}</td>
                        <td className="py-3 px-4 font-mono text-zinc-400">{u.email}</td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              u.role === 'super_admin' || u.role === 'admin'
                                ? 'crimson'
                                : u.role === 'editor'
                                  ? 'warning'
                                  : 'secondary'
                            }
                          >
                            {u.role.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={u.status === 'active' ? 'success' : 'crimson'}>
                            {u.status}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => {
                                setSelectedUser(u);
                                setNewRole(u.role);
                              }}
                            >
                              <Edit2 className="w-3 h-3 mr-1" />
                              Edit Role
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={statusUpdatingId === u.id}
                              onClick={() => handleStatusChange(u)}
                              aria-label={
                                u.status === 'active' ? `Suspend ${u.name}` : `Restore ${u.name}`
                              }
                            >
                              {u.status === 'active' ? (
                                <>
                                  <Ban className="mr-1 h-3 w-3" /> Suspend
                                </>
                              ) : (
                                <>
                                  <RotateCcw className="mr-1 h-3 w-3" /> Restore
                                </>
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </main>
      </div>

      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl max-w-sm w-full p-6 space-y-4">
            <h2 className="text-sm font-bold text-white">Modify Role</h2>
            <p className="text-xs text-zinc-400">
              Update role for <strong>{selectedUser.name}</strong> ({selectedUser.email}).
            </p>
            <div className="space-y-2 text-xs">
              <label className="font-semibold text-zinc-300">Assign Role</label>
              <select
                value={newRole}
                onChange={e => setNewRole(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-rose-500"
              >
                <option value="reader">Reader</option>
                <option value="writer">Writer</option>
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
              <Button variant="ghost" size="sm" onClick={() => setSelectedUser(null)}>
                Cancel
              </Button>
              <Button variant="crimson" size="sm" onClick={handleUpdateRole} disabled={isUpdating}>
                {isUpdating ? 'Saving...' : 'Save Role'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {addAdminOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-white">Add an administrator</h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Choose an existing active account, then confirm the Administrator role. New team
                  members must register or sign in with Google first.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddAdminOpen(false)}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
                aria-label="Close administrator picker"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="relative mt-5 block">
              <span className="sr-only">Find a registered user</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <input
                autoFocus
                value={adminSearch}
                onChange={event => setAdminSearch(event.target.value)}
                placeholder="Search name or email"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 py-2.5 pl-10 pr-3 text-sm text-white placeholder:text-zinc-500 focus:border-rose-500 focus:outline-none"
              />
            </label>
            <div className="mt-3 max-h-64 space-y-1 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950 p-1">
              {registeredCandidates.length > 0 ? (
                registeredCandidates.map(user => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => selectAdministrator(user)}
                    className="flex w-full items-center justify-between gap-3 rounded-md px-3 py-3 text-left hover:bg-zinc-800"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-white">
                        {user.name}
                      </span>
                      <span className="block truncate text-xs text-zinc-400">{user.email}</span>
                    </span>
                    <Badge variant="secondary">{user.role}</Badge>
                  </button>
                ))
              ) : (
                <p className="px-3 py-8 text-center text-sm text-zinc-500">
                  No eligible registered users found.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
