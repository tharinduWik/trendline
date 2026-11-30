'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth-client';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { DashboardStatCard } from '@/components/admin/DashboardStatCard';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  Users,
  FileText,
  CheckCircle2,
  AlertCircle,
  FilePlus,
  FolderTree,
  Edit3,
  Eye,
  History,
  Globe,
  Sparkles,
} from 'lucide-react';

interface EditorialDashboardStats {
  metrics: {
    total: number;
    draft: number;
    pendingReview: number;
    changesRequired: number;
    approved: number;
    published: number;
    myArticles: number;
  };
  recentArticles: Array<{
    _id: string;
    title: string;
    slug: string;
    status: string;
    version: number;
    updatedAt: string;
    categoryId?: { name: string };
  }>;
  categoryDistribution: Array<{
    name: string;
    count: number;
  }>;
}

interface UserListItem {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  emailVerified: boolean;
  createdAt: string;
}

interface AuditLogItem {
  id: string;
  action: string;
  actorEmail?: string;
  performedBy?: string;
  targetType?: string;
  targetResource?: string;
  timestamp: string;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [editorialStats, setEditorialStats] = useState<EditorialDashboardStats | null>(null);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Role Edit State for Administrators
  const [selectedUser, setSelectedUser] = useState<UserListItem | null>(null);
  const [newRole, setNewRole] = useState<string>('writer');
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const userRole = (session?.user as any)?.role || 'reader';
  const isAdmin = userRole === 'admin' || userRole === 'super_admin';

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push('/login?callbackUrl=/admin');
      return;
    }

    if (session?.user) {
      if (!['writer', 'editor', 'admin', 'super_admin'].includes(userRole)) {
        router.push('/');
        return;
      }

      const fetches: Promise<any>[] = [fetch('/api/v1/editorial/dashboard').then(r => r.json())];

      if (isAdmin) {
        fetches.push(fetch('/api/v1/admin/users?limit=5').then(r => r.json()));
        fetches.push(fetch('/api/v1/admin/audit-logs?limit=5').then(r => r.json()));
      }

      Promise.all(fetches)
        .then(([editorialRes, usersRes, logsRes]) => {
          if (editorialRes.data) setEditorialStats(editorialRes.data);
          if (usersRes?.data) setUsers(usersRes.data.users || []);
          if (logsRes?.data) setAuditLogs(logsRes.data.auditLogs || []);
          setLoading(false);
        })
        .catch(err => {
          setError(err.message || 'Failed to load editorial dashboard telemetry.');
          setLoading(false);
        });
    }
  }, [session, isPending, router, userRole, isAdmin]);

  const handleRoleChange = async () => {
    if (!selectedUser) return;
    setIsUpdatingRole(true);
    setActionSuccess(null);
    setError(null);

    try {
      const res = await fetch(`/api/v1/admin/users/${selectedUser.id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to update user role');

      setActionSuccess(`Successfully updated role for ${selectedUser.name} to ${newRole}`);
      setUsers(users.map(u => (u.id === selectedUser.id ? { ...u, role: newRole } : u)));
      setSelectedUser(null);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsUpdatingRole(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-zinc-950">
          <div className="max-w-7xl mx-auto space-y-8">
            {/* Newsroom Top Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-zinc-800 pb-6">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-rose-950/80 border border-rose-800 text-rose-300 font-bold">
                    Newsroom Command
                  </span>
                  <span className="text-xs text-zinc-500 font-mono">
                    Session: {session?.user?.name} ({userRole.replace('_', ' ')})
                  </span>
                </div>
                <h1 className="text-2xl lg:text-3xl font-serif font-bold tracking-tight text-white">
                  Editorial Newsroom Dashboard
                </h1>
                <p className="text-xs text-zinc-400 mt-1">
                  Real-time article workflows, editorial tasks, content taxonomy, and publication
                  readiness.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Link href="/admin/ai-studio">
                  <Button variant="crimson" size="sm">
                    <Sparkles className="w-4 h-4 mr-1.5" />
                    AI Article Studio
                  </Button>
                </Link>
                <Link href="/admin/articles/create">
                  <Button variant="secondary" size="sm">
                    <FilePlus className="w-4 h-4 mr-1.5" />
                    Write Manually
                  </Button>
                </Link>
                <Link href="/admin/articles">
                  <Button variant="outline" size="sm">
                    All Articles
                  </Button>
                </Link>
              </div>
            </div>

            {/* Error & Feedback Banners */}
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}
            {actionSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{actionSuccess}</span>
              </div>
            )}

            {/* KPI Stat Cards (Minimalistic) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <DashboardStatCard
                label="Published Live"
                value={editorialStats?.metrics?.published ?? 0}
                helperText="Visible to readers"
                icon={<Globe className="w-4 h-4 text-rose-500" />}
                accent="crimson"
              />
              <DashboardStatCard
                label="Drafts"
                value={editorialStats?.metrics?.draft ?? 0}
                helperText="In progress"
                icon={<Edit3 className="w-4 h-4 text-amber-500" />}
                accent="gold"
              />
              <DashboardStatCard
                label="Total Articles"
                value={editorialStats?.metrics?.total ?? 0}
                helperText="All stories"
                icon={<FileText className="w-4 h-4 text-emerald-500" />}
                accent="emerald"
              />
            </div>

            {/* Middle Grid: Recent Articles & Category Distribution */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Recent Articles Stream (2 cols) */}
              <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">Recent Newsroom Activity</h3>
                    <p className="text-xs text-zinc-400">Recently drafted and updated stories</p>
                  </div>
                  <Link href="/admin/articles">
                    <Button variant="ghost" size="sm">
                      View All
                    </Button>
                  </Link>
                </div>

                {loading ? (
                  <div className="py-8 text-center text-xs text-zinc-500">
                    Loading recent stories...
                  </div>
                ) : !editorialStats?.recentArticles?.length ? (
                  <div className="py-8 text-center text-xs text-zinc-500 border border-dashed border-zinc-800 rounded-lg">
                    No articles drafted yet. Click "Create Article" to start your first story.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {editorialStats.recentArticles.map(art => (
                      <div
                        key={art._id}
                        className="p-3 rounded-lg bg-zinc-950 border border-zinc-800/80 flex items-center justify-between hover:border-zinc-700 transition-colors text-xs"
                      >
                        <div className="space-y-0.5 max-w-lg">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white truncate">{art.title}</span>
                            <Badge
                              variant={
                                art.status === 'APPROVED'
                                  ? 'success'
                                  : art.status === 'PENDING_REVIEW'
                                    ? 'warning'
                                    : art.status === 'CHANGES_REQUIRED'
                                      ? 'crimson'
                                      : 'outline'
                              }
                            >
                              {art.status.replace('_', ' ')}
                            </Badge>
                          </div>
                          <div className="text-[11px] text-zinc-500 font-mono">
                            {art.categoryId?.name || 'General'} • Rev v{art.version} • Updated{' '}
                            {new Date(art.updatedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Link href={`/admin/articles/${art._id}/preview`} target="_blank">
                            <button
                              className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white"
                              title="Preview"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          </Link>
                          <Link href={`/admin/articles/${art._id}/edit`}>
                            <button
                              className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                              title="Edit"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Category Distribution (1 col) */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FolderTree className="w-4 h-4 text-rose-500" />
                    Category Breakdown
                  </h3>
                  <p className="text-xs text-zinc-400">Content distribution across verticals</p>
                </div>

                {!editorialStats?.categoryDistribution?.length ? (
                  <div className="py-8 text-center text-xs text-zinc-500">
                    No categorical data available.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {editorialStats.categoryDistribution.map(cat => (
                      <div key={cat.name} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-zinc-300 font-medium">{cat.name}</span>
                          <span className="font-mono text-zinc-400">{cat.count} articles</span>
                        </div>
                        <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                          <div
                            className="bg-rose-500 h-1.5 rounded-full"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  8,
                                  (cat.count / (editorialStats.metrics?.total || 1)) * 100,
                                ),
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Administrative Management Tables (For Admin/Super Admin only) */}
            {isAdmin && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-zinc-800">
                {/* Users Management */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-2">
                        <Users className="w-4 h-4 text-purple-400" />
                        Staff & User Accounts
                      </h3>
                      <p className="text-xs text-zinc-400">Manage newsroom roles and privileges</p>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-zinc-800 text-[11px] font-mono text-zinc-400 uppercase">
                          <th className="py-2 px-3">Name</th>
                          <th className="py-2 px-3">Role</th>
                          <th className="py-2 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {users.map(u => (
                          <tr key={u.id} className="hover:bg-zinc-800/20">
                            <td className="py-2 px-3">
                              <div className="font-semibold text-white">{u.name}</div>
                              <div className="text-[10px] text-zinc-500 font-mono">{u.email}</div>
                            </td>
                            <td className="py-2 px-3">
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
                            <td className="py-2 px-3 text-right">
                              <button
                                onClick={() => {
                                  setSelectedUser(u);
                                  setNewRole(u.role);
                                }}
                                className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-[10px] font-semibold"
                              >
                                Edit Role
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Audit Logs Stream */}
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <History className="w-4 h-4 text-blue-400" />
                      Security Audit Stream
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Immutable administrative and editorial audit events
                    </p>
                  </div>

                  <div className="space-y-2">
                    {auditLogs.map(log => (
                      <div
                        key={log.id}
                        className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800/80 text-xs flex items-center justify-between"
                      >
                        <div className="space-y-0.5">
                          <span className="font-mono text-zinc-200 font-bold">{log.action}</span>
                          <div className="text-[10px] text-zinc-500 font-mono">
                            By {log.actorEmail || log.performedBy || 'System'}
                          </div>
                        </div>
                        <span className="text-[10px] text-zinc-500 font-mono">
                          {new Date(log.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Role Edit Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl max-w-sm w-full p-6 space-y-4">
            <h2 className="text-sm font-bold text-white">Modify Newsroom Role</h2>
            <p className="text-xs text-zinc-400">
              Update editorial authority for <strong>{selectedUser.name}</strong> (
              {selectedUser.email}).
            </p>
            <div className="space-y-2 text-xs">
              <label className="font-semibold text-zinc-300">Assign Role</label>
              <select
                value={newRole}
                onChange={e => setNewRole(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-rose-500"
              >
                <option value="reader">Reader (Public Only)</option>
                <option value="writer">Writer (Draft & Submit)</option>
                <option value="editor">Editor (Review & Approve)</option>
                <option value="admin">Admin (Full Control)</option>
                <option value="super_admin">Super Admin (Root)</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
              <Button variant="ghost" size="sm" onClick={() => setSelectedUser(null)}>
                Cancel
              </Button>
              <Button
                variant="crimson"
                size="sm"
                onClick={handleRoleChange}
                disabled={isUpdatingRole}
              >
                {isUpdatingRole ? 'Updating...' : 'Save Role'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
