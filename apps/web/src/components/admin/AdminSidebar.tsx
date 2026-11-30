'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from '@/lib/auth-client';
import {
  LayoutDashboard,
  FileText,
  FilePlus,
  FolderTree,
  ShieldAlert,
  Settings,
  Image,
  Sparkles,
  Lock,
} from 'lucide-react';
import { BrandLogo } from '../brand/BrandLogo';

export function AdminSidebar() {
  const pathname = usePathname() || '/admin';
  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role || 'reader';

  const isWriter = userRole === 'writer';
  const isEditor = userRole === 'editor';
  const isAdmin = userRole === 'admin' || userRole === 'super_admin';

  const editorialItems = [
    { label: 'Dashboard', href: '/admin', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'AI Article Studio', href: '/admin/ai-studio', icon: <Sparkles className="w-4 h-4 text-rose-500" /> },
    { label: 'Write Manual Article', href: '/admin/articles/create', icon: <FilePlus className="w-4 h-4" /> },
    { label: 'Articles', href: '/admin/articles', icon: <FileText className="w-4 h-4" /> },
    { label: 'Media', href: '/admin/media', icon: <Image className="w-4 h-4" /> },
  ];

  const contentItems = !isWriter
    ? [
        {
          label: 'Categories',
          href: '/admin/categories',
          icon: <FolderTree className="w-4 h-4" />,
        },
      ]
    : [];

  const adminItems = isAdmin
    ? [
        {
          label: 'Users',
          href: '/admin/users',
          icon: <ShieldAlert className="w-4 h-4" />,
        },
        { label: 'Settings', href: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
      ]
    : isEditor
      ? [{ label: 'Settings', href: '/admin/settings', icon: <Settings className="w-4 h-4" /> }]
      : [];

  const futureModules: Array<{ label: string; phase: string; icon: React.ReactNode }> = [];

  return (
    <aside className="w-64 bg-zinc-950 text-zinc-300 border-r border-zinc-800 min-h-screen flex flex-col justify-between p-4 shrink-0">
      <div className="space-y-6">
        {/* Brand Header */}
        <div className="pt-2 px-2 flex items-center justify-between">
          <BrandLogo variant="compact" size="sm" />
          <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-300 border border-zinc-700">
            {userRole.replace('_', ' ')}
          </span>
        </div>

        {/* Navigation Sections */}
        <nav className="space-y-5" aria-label="Admin Navigation">
          {/* 1. Editorial Section */}
          <div className="space-y-1">
            <h4 className="text-[10px] font-mono uppercase font-bold text-zinc-500 px-2 tracking-wider">
              Editorial Newsroom
            </h4>
            {editorialItems.map(item => {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={`flex items-center justify-between px-2.5 py-2 rounded text-xs font-medium transition-colors ${
                    pathname === item.href.split('?')[0]
                      ? 'bg-rose-600 text-white font-semibold'
                      : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="shrink-0">{item.icon}</span>
                    <span>{item.label}</span>
                  </div>
                </Link>
              );
            })}
          </div>

          {/* 2. Content Management Section */}
          {contentItems.length > 0 && (
            <div className="space-y-1">
              <h4 className="text-[10px] font-mono uppercase font-bold text-zinc-500 px-2 tracking-wider">
                Content Management
              </h4>
              {contentItems.map(item => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`flex items-center justify-between px-2.5 py-2 rounded text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-rose-600 text-white font-semibold'
                        : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="shrink-0">{item.icon}</span>
                      <span>{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* 3. Administration Section */}
          {adminItems.length > 0 && (
            <div className="space-y-1">
              <h4 className="text-[10px] font-mono uppercase font-bold text-zinc-500 px-2 tracking-wider">
                Administration
              </h4>
              {adminItems.map(item => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.label}
                    href={item.href}
                    className={`flex items-center justify-between px-2.5 py-2 rounded text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-rose-600 text-white font-semibold'
                        : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="shrink-0">{item.icon}</span>
                      <span>{item.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* 4. Future Modules (Explicitly marked unavailable) */}
          <div className="space-y-1 pt-2 border-t border-zinc-900">
            <h4 className="text-[10px] font-mono uppercase font-bold text-zinc-600 px-2 tracking-wider flex items-center justify-between">
              <span>Future Modules</span>
              <Lock className="w-3 h-3 text-zinc-600" />
            </h4>
            {futureModules.map(item => (
              <div
                key={item.label}
                className="flex items-center justify-between px-2.5 py-1.5 rounded text-xs text-zinc-600 cursor-not-allowed select-none opacity-60"
                title={`${item.label} will be enabled in ${item.phase}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="shrink-0">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-500">
                  {item.phase}
                </span>
              </div>
            ))}
          </div>
        </nav>
      </div>

      {/* Footer Operator Info */}
      <div className="pt-4 border-t border-zinc-900 px-2 text-[11px] text-zinc-500">
        <p className="font-semibold text-zinc-400 truncate">{session?.user?.name || 'Operator'}</p>
        <p className="text-[10px] font-mono truncate">{session?.user?.email}</p>
      </div>
    </aside>
  );
}
