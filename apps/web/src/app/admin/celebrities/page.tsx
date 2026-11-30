'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Users, Plus, Search, Edit2, AlertCircle, CheckCircle2 } from 'lucide-react';

interface CelebrityItem {
  _id: string;
  name: string;
  slug: string;
  primaryNiche: string;
  aliases: string[];
  bio?: string;
  isActive: boolean;
}

export default function CelebritiesPage() {
  const [celebrities, setCelebrities] = useState<CelebrityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCeleb, setEditingCeleb] = useState<CelebrityItem | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [primaryNiche, setPrimaryNiche] = useState('General Entertainment');
  const [aliasesInput, setAliasesInput] = useState('');
  const [bio, setBio] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchCelebrities = useCallback(async () => {
    try {
      const q = search ? `?q=${encodeURIComponent(search)}` : '';
      const res = await fetch(`/api/v1/editorial/celebrities${q}`);
      const data = await res.json();
      if (data.error) throw new Error(data.error.message);
      setCelebrities(data.data || []);
      setLoading(false);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch celebrities');
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchCelebrities();
  }, [fetchCelebrities]);

  const openCreateModal = () => {
    setEditingCeleb(null);
    setName('');
    setSlug('');
    setPrimaryNiche('General Entertainment');
    setAliasesInput('');
    setBio('');
    setIsModalOpen(true);
  };

  const openEditModal = (c: CelebrityItem) => {
    setEditingCeleb(c);
    setName(c.name);
    setSlug(c.slug);
    setPrimaryNiche(c.primaryNiche || 'General Entertainment');
    setAliasesInput((c.aliases || []).join(', '));
    setBio(c.bio || '');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const endpoint = editingCeleb
        ? `/api/v1/editorial/celebrities/${editingCeleb._id}`
        : '/api/v1/editorial/celebrities';
      const method = editingCeleb ? 'PUT' : 'POST';

      const aliases = aliasesInput
        .split(',')
        .map(a => a.trim())
        .filter(Boolean);

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim() || undefined,
          primaryNiche,
          aliases,
          bio: bio.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || 'Failed to save celebrity');

      setSuccess(`Celebrity '${name}' saved successfully.`);
      setIsModalOpen(false);
      fetchCelebrities();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8 bg-zinc-950">
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold font-serif tracking-tight text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-rose-500" />
                  Celebrity Profiles
                </h1>
                <p className="text-xs text-zinc-400">
                  Authoritative entertainment figures and associated editorial taxonomy.
                </p>
              </div>
              <Button variant="crimson" size="sm" onClick={openCreateModal}>
                <Plus className="w-4 h-4 mr-1.5" />
                Add Celebrity
              </Button>
            </div>

            {/* Search */}
            <div className="relative max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-zinc-500" />
              <input
                type="text"
                placeholder="Search celebrity name or alias..."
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
                <div className="p-8 text-center text-xs text-zinc-400">
                  Loading celebrity profiles...
                </div>
              ) : celebrities.length === 0 ? (
                <div className="p-12 text-center text-xs text-zinc-500">
                  No celebrity records found. Create the first profile.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-zinc-800 bg-zinc-950/50 text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
                      <th className="py-3 px-4">Name / Primary Niche</th>
                      <th className="py-3 px-4">Slug</th>
                      <th className="py-3 px-4">Aliases</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {celebrities.map(celeb => (
                      <tr key={celeb._id} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-white">{celeb.name}</div>
                          <div className="text-[11px] text-zinc-400">{celeb.primaryNiche}</div>
                        </td>
                        <td className="py-3 px-4 font-mono text-zinc-400">
                          /celebrity/{celeb.slug}
                        </td>
                        <td className="py-3 px-4 text-zinc-300">
                          {celeb.aliases?.length > 0 ? (
                            <span className="text-[11px]">{celeb.aliases.join(', ')}</span>
                          ) : (
                            <span className="text-zinc-600">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <Badge variant={celeb.isActive ? 'success' : 'secondary'}>
                            {celeb.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => openEditModal(celeb)}
                            className="p-1.5 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h2 className="text-base font-bold text-white">
              {editingCeleb ? 'Edit Celebrity Profile' : 'Add Celebrity'}
            </h2>
            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-zinc-300">Full Public Name *</label>
                <input
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. Zendaya"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-rose-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-zinc-300">
                  Primary Entertainment Vertical
                </label>
                <input
                  type="text"
                  value={primaryNiche}
                  onChange={e => setPrimaryNiche(e.target.value)}
                  placeholder="e.g. Film & Television, Music, Pop Culture"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-zinc-300">Aliases (comma-separated)</label>
                <input
                  type="text"
                  value={aliasesInput}
                  onChange={e => setAliasesInput(e.target.value)}
                  placeholder="e.g. Zendaya Coleman, Day"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-zinc-300">Editorial Bio</label>
                <textarea
                  value={bio}
                  onChange={e => setBio(e.target.value)}
                  rows={3}
                  maxLength={1000}
                  placeholder="Neutral biographical summary for celebrity coverage..."
                  className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-white focus:outline-none focus:border-rose-500 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
                <Button variant="ghost" type="button" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button variant="crimson" type="submit" disabled={submitting}>
                  {submitting ? 'Saving...' : 'Save Profile'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
