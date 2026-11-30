'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Badge } from '@/components/ui/Badge';
import { UserCheck, AlertCircle } from 'lucide-react';

interface AuthorItem {
  _id: string;
  name: string;
  role: string;
  bio?: string;
  image?: string;
  articleCount: number;
  createdAt: string;
}

export default function AuthorsPage() {
  const [authors, setAuthors] = useState<AuthorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAuthors = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/editorial/authors');
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      setAuthors(data.data || []);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch author profiles');
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAuthors();
  }, [fetchAuthors]);

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-zinc-950">
          <div className="max-w-6xl mx-auto space-y-6">
            <div>
              <h1 className="text-2xl font-bold font-serif tracking-tight text-white flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-rose-500" />
                Editorial Authors & Bylines
              </h1>
              <p className="text-xs text-zinc-400">
                Authorized staff writers, editors, and published journalists. Private emails are
                strictly protected.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Authors Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              {loading ? (
                <div className="p-8 text-center text-xs text-zinc-400">Loading authors...</div>
              ) : authors.length === 0 ? (
                <div className="p-12 text-center text-xs text-zinc-500">
                  No staff authors found.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-950/50 text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                      <th className="py-3 px-4">Author Name</th>
                      <th className="py-3 px-4">Editorial Role</th>
                      <th className="py-3 px-4">Published Articles</th>
                      <th className="py-3 px-4">Bio / Byline Profile</th>
                      <th className="py-3 px-4 text-right">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {authors.map(author => (
                      <tr key={author._id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center font-bold text-xs text-rose-400">
                              {author.name.charAt(0)}
                            </div>
                            <span className="font-semibold text-white">{author.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              author.role === 'super_admin' || author.role === 'admin'
                                ? 'crimson'
                                : author.role === 'editor'
                                  ? 'warning'
                                  : 'secondary'
                            }
                          >
                            {author.role.replace('_', ' ')}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 font-mono text-zinc-300">{author.articleCount}</td>
                        <td className="py-3 px-4 text-zinc-400 max-w-md">
                          {author.bio || (
                            <span className="text-zinc-600 italic">No bio entered</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-zinc-500 text-[11px]">
                          {new Date(author.createdAt).toLocaleDateString([], {
                            year: 'numeric',
                            month: 'short',
                          })}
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
    </div>
  );
}
