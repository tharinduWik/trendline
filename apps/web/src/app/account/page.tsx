'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { SiteHeader } from '@/components/editorial/SiteHeader';
import { SiteFooter } from '@/components/editorial/SiteFooter';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { useSession, signOut } from '@/lib/auth-client';
import {
  User,
  Shield,
  CreditCard,
  Bookmark,
  LogOut,
  AlertCircle,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  status: string;
  bio?: string;
}

interface SubscriptionInfo {
  plan: string;
  status: string;
  isSimulated: boolean;
  expiresAt: string | null;
}

export default function AccountPage() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [saving, setSaving] = useState(false);
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    if (!isPending && !session?.user) {
      router.push('/login?callbackUrl=/account');
      return;
    }

    if (session?.user) {
      fetch('/api/v1/account/me')
        .then(res => {
          if (!res.ok) throw new Error('Failed to load profile');
          return res.json();
        })
        .then(payload => {
          const userData = payload.data?.user || payload.data;
          const subData = payload.data?.subscription;
          if (userData) {
            setProfile(userData);
            setName(userData.name || '');
            setBio(userData.bio || '');
          }
          if (subData) {
            setSubscription(subData);
          }
        })
        .catch(() => {
          // Fallback to session user data
          if (session?.user) {
            setName(session.user.name || '');
          }
        });
    }
  }, [session, isPending, router]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch('/api/v1/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, bio }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error?.message || 'Failed to update profile.');
      }

      setMessage({ text: 'Profile updated successfully.', type: 'success' });
      if (profile) {
        setProfile({ ...profile, name, bio });
      }
    } catch (err: any) {
      setMessage({ text: err.message || 'Error updating profile', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeAllSessions = async () => {
    if (!confirm('Are you sure you want to sign out from all devices?')) return;
    setRevoking(true);
    try {
      await fetch('/api/v1/account/sessions/revoke-all', { method: 'POST' });
      await signOut();
      router.push('/login');
    } catch {
      alert('Error revoking sessions.');
      setRevoking(false);
    }
  };

  if (isPending || !session?.user) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-600"></div>
      </div>
    );
  }

  const roleBadgeVariant = (role: string) => {
    switch (role) {
      case 'super_admin':
      case 'admin':
        return 'crimson';
      case 'editor':
        return 'warning';
      case 'writer':
        return 'gold';
      default:
        return 'secondary';
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
      <SiteHeader />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-8 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h1 className="text-3xl font-serif font-bold text-zinc-900 dark:text-zinc-50">
              Account Settings
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Manage your personal profile, security sessions, and subscription preferences.
            </p>
          </div>
          <div className="flex items-center gap-3">
            {profile?.role && ['editor', 'admin', 'super_admin'].includes(profile.role) && (
              <Link href="/admin">
                <Button variant="crimson" size="sm" className="font-semibold gap-1.5">
                  <Shield className="w-4 h-4" /> Editorial Portal
                </Button>
              </Link>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await signOut();
                router.push('/');
              }}
              className="gap-1.5"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </Button>
          </div>
        </div>

        {message && (
          <div
            className={`mt-6 p-4 rounded-md flex items-start gap-3 border ${
              message.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200'
            }`}
          >
            {message.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            )}
            <span className="text-sm font-medium">{message.text}</span>
          </div>
        )}

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Left Column: Account Details & Edit Profile */}
          <div className="md:col-span-2 space-y-6">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 shadow-sm">
              <h2 className="text-lg font-serif font-bold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-rose-600" /> Profile Information
              </h2>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <Input
                    label="Full name"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wide mb-1">
                    Email address
                  </label>
                  <input
                    type="email"
                    disabled
                    value={session.user.email}
                    className="flex h-10 w-full rounded border border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/50 px-3 py-2 text-sm text-zinc-500 cursor-not-allowed"
                  />
                  <p className="mt-1 text-xs text-zinc-500">
                    Contact support to update your verified email.
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wide mb-1">
                    Author / Reader Bio
                  </label>
                  <textarea
                    rows={3}
                    value={bio}
                    onChange={e => setBio(e.target.value)}
                    placeholder="Brief bio for published editorial profiles..."
                    className="w-full rounded border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div className="pt-2">
                  <Button type="submit" variant="crimson" isLoading={saving}>
                    Save Changes
                  </Button>
                </div>
              </form>
            </div>

            {/* Security Section */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 shadow-sm">
              <h2 className="text-lg font-serif font-bold text-zinc-900 dark:text-zinc-100 mb-2 flex items-center gap-2">
                <Lock className="w-5 h-5 text-rose-600" /> Active Sessions & Security
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-4">
                If you suspect unauthorized access or logged in from a shared computer, revoke all
                active sessions immediately.
              </p>
              <Button
                variant="outline"
                onClick={handleRevokeAllSessions}
                isLoading={revoking}
                className="text-red-600 border-red-300 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                Sign Out from All Devices
              </Button>
            </div>
          </div>

          {/* Right Column: Roles & Subscription Entitlements */}
          <div className="space-y-6">
            {/* Role Card */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 shadow-sm">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 mb-3 flex items-center gap-2">
                <Shield className="w-4 h-4 text-zinc-500" /> Account Role
              </h3>
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold capitalize text-zinc-900 dark:text-zinc-100">
                  {profile?.role || 'reader'}
                </span>
                <Badge variant={roleBadgeVariant(profile?.role || 'reader')}>
                  {(profile?.role || 'reader').toUpperCase()}
                </Badge>
              </div>
              <p className="mt-3 text-xs text-zinc-500 leading-relaxed">
                Roles define your administrative and newsroom permissions. Roles are decoupled from
                subscription entitlements.
              </p>
            </div>

            {/* Subscription Card */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 shadow-sm">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 mb-3 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-zinc-500" /> Membership Tier
              </h3>
              <div className="flex items-center justify-between">
                <span className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {subscription?.plan
                    ? subscription.plan.replace('_', ' ').toUpperCase()
                    : 'FREE READER'}
                </span>
                <Badge variant={subscription?.status === 'active' ? 'success' : 'secondary'}>
                  {(subscription?.status || 'active').toUpperCase()}
                </Badge>
              </div>
              <p className="mt-3 text-xs text-zinc-500 leading-relaxed">
                Enjoy ad-supported daily trending coverage. Upgrade to Trendline Plus for ad-free
                reading and premium investigative scoops.
              </p>
              <div className="mt-4 pt-4 border-t border-zinc-200 dark:border-zinc-800">
                <Button variant="outline" size="sm" className="w-full text-xs">
                  Manage Subscription
                </Button>
              </div>
            </div>

            {/* Quick Links */}
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg p-6 shadow-sm">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-500 mb-3 flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-zinc-500" /> Saved Articles
              </h3>
              <p className="text-xs text-zinc-500 mb-4">
                Quickly access your saved bookmarks and reading history.
              </p>
              <Link href="/bookmarks">
                <Button variant="secondary" size="sm" className="w-full text-xs">
                  View Bookmarks (0)
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
