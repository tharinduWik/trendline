'use client';

import React, { useEffect, useState } from 'react';
import { AdminHeader } from '@/components/admin/AdminHeader';
import { AdminSidebar } from '@/components/admin/AdminSidebar';
import { Button } from '@/components/ui/Button';
import {
  Settings,
  Sparkles,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Database,
  Cloud,
  Shield,
} from 'lucide-react';

export default function AdminSettingsPage() {
  const [prompt, setPrompt] = useState('');
  const [defaultPrompt, setDefaultPrompt] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/v1/admin/settings/ai-prompt')
      .then(r => r.json())
      .then(res => {
        if (res.data) {
          setPrompt(res.data.prompt || '');
          setDefaultPrompt(res.data.defaultPrompt || '');
        }
        setLoading(false);
      })
      .catch(() => {
        setErrorMsg('Failed to load AI prompt settings.');
        setLoading(false);
      });
  }, []);

  const handleSavePrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/v1/admin/settings/ai-prompt', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error?.message || 'Failed to save AI prompt');
      }
      setSavedMsg('AI writing prompt saved! All new AI articles will use this style.');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    if (defaultPrompt) {
      setPrompt(defaultPrompt);
      setSavedMsg(null);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans">
      <AdminHeader />
      <div className="flex-1 flex overflow-hidden">
        <AdminSidebar />
        <main className="flex-1 overflow-y-auto p-6 lg:p-8">
          <div className="max-w-4xl mx-auto space-y-6">
            <div>
              <h1 className="text-2xl font-bold font-serif tracking-tight text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-zinc-400" />
                Settings
              </h1>
              <p className="text-xs text-zinc-400 mt-1">
                Customize how the AI writes your articles and review platform configuration.
              </p>
            </div>

            {/* Editable AI Writing Prompt Card */}
            <form
              onSubmit={handleSavePrompt}
              className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-rose-500" />
                    AI Article Writing Prompt
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Controls the tone, energy, and writing style when Gemini generates full articles.
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleResetDefault}
                  disabled={loading || saving}
                  className="text-xs self-start"
                >
                  <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
                  Reset to Default
                </Button>
              </div>

              {savedMsg && (
                <div className="p-3 rounded-lg bg-emerald-950/60 border border-emerald-800 text-xs text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{savedMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-800 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {loading ? (
                <div className="h-32 bg-zinc-950 rounded-lg border border-zinc-800 animate-pulse" />
              ) : (
                <textarea
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  rows={5}
                  minLength={20}
                  maxLength={4000}
                  required
                  placeholder="Describe how the AI should write your articles..."
                  className="w-full rounded-lg bg-zinc-950 border border-zinc-800 p-3.5 text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-rose-500 transition-colors leading-relaxed"
                />
              )}

              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-zinc-500 font-mono">
                  {prompt.length}/4000 characters
                </span>
                <Button type="submit" variant="crimson" size="sm" disabled={loading || saving}>
                  <Save className="w-3.5 h-3.5 mr-1.5" />
                  {saving ? 'Saving...' : 'Save Prompt'}
                </Button>
              </div>
            </form>

            {/* Clean Infrastructure Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-rose-500 font-bold text-xs uppercase font-mono">
                  <Database className="w-4 h-4" />
                  Database
                </div>
                <p className="text-xs text-zinc-400">MongoDB Atlas (`media_db`)</p>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-blue-400 font-bold text-xs uppercase font-mono">
                  <Cloud className="w-4 h-4" />
                  Media Storage
                </div>
                <p className="text-xs text-zinc-400">Cloudflare R2 (Single WebP 1200px)</p>
              </div>

              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase font-mono">
                  <Shield className="w-4 h-4" />
                  AI Provider
                </div>
                <p className="text-xs text-zinc-400">Google Gemini Flash</p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
