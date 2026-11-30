'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import {
  Tag as TagIcon,
  Plus,
  Search,
  Trash2,
  Edit2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

interface TagItem {
  _id: string;
  name: string;
  slug: string;
  articleCount: number;
}

export default function TagsPage() {
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTag, setEditingTag] = useState<TagItem | null>(null);
  const [tagName, setTagName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTags = useCallback(async () => {
    try {
      const q = search ? `?q=${encodeURIComponent(search)}` : '';
      const res = await fetch(`/api/v1/editorial/tags${q}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      setTags(data.data || []);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch tags');
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchTags();
  }, [fetchTags]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const endpoint = editingTag
        ? `/api/v1/editorial/tags/${editingTag._id}`
        : '/api/v1/editorial/tags';
      const method = editingTag ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: tagName.trim() }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to save tag');

      setSuccess(`Tag '${tagName}' saved.`);
      setIsModalOpen(false);
      setTagName('');
      fetchTags();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (tag: TagItem) => {
    if (!window.confirm(`Delete tag '#${tag.name}'?`)) return;
    try {
      const res = await fetch(`/api/v1/editorial/tags/${tag._id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to delete tag');
      setSuccess(`Tag '#${tag.name}' deleted.`);
      fetchTags();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-zinc-950">
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold font-serif tracking-tight text-white flex items-center gap-2">
                  <TagIcon className="w-5 h-5 text-rose-500" />
                  Tag Management
                </h1>
                <p className="text-xs text-zinc-400">
                  Manage normalized topic tags, keyword taxonomy, and article associations.
                </p>
              </div>
              <Button
                variant="crimson"
                size="sm"
                onClick={() => {
                  setEditingTag(null);
                  setTagName('');
                  setIsModalOpen(true);
                }}
              >
                <Plus className="w-4 h-4 mr-1.5" />
                Add Tag
              </Button>
            </div>

            {/* Search */}
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
              <input
                type="text"
                placeholder="Search tags..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-rose-500"
              />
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

            {/* Table */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
              {loading ? (
                <div className="p-8 text-center text-xs text-zinc-400">Loading tags...</div>
              ) : tags.length === 0 ? (
                <div className="p-12 text-center text-xs text-zinc-500">No tags found.</div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-950/50 text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                      <th className="py-3 px-4">Tag Name</th>
                      <th className="py-3 px-4">Slug</th>
                      <th className="py-3 px-4">Articles Count</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {tags.map(t => (
                      <tr key={t._id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3 px-4 font-semibold text-white">#{t.name}</td>
                        <td className="py-3 px-4 font-mono text-zinc-400">/tag/{t.slug}</td>
                        <td className="py-3 px-4 font-mono text-zinc-300">{t.articleCount}</td>
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => {
                                setEditingTag(t);
                                setTagName(t.name);
                                setIsModalOpen(true);
                              }}
                              className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDelete(t)}
                              className="p-1.5 rounded hover:bg-zinc-800 text-zinc-500 hover:text-rose-400 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl max-w-sm w-full p-6 space-y-4">
            <h2 className="text-base font-bold text-white">
              {editingTag ? 'Edit Tag' : 'Create Tag'}
            </h2>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-zinc-300">Tag Name *</label>
                <input
                  type="text"
                  value={tagName}
                  onChange={e => setTagName(e.target.value)}
                  placeholder="e.g. oscars-2026"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-rose-500"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="crimson" type="submit" disabled={submitting}>
                  Save
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
