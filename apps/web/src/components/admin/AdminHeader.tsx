'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Plus, Sparkles, ExternalLink } from 'lucide-react';
import { Button } from '../ui/Button';
import { ThemeToggle } from '../ui/ThemeToggle';

export interface AdminHeaderProps {
  breadcrumbs?: Array<{ label: string; href?: string }>;
  title?: string;
  onNewArticle?: () => void;
}

interface RouteMeta {
  breadcrumbs: Array<{ label: string; href?: string }>;
  title: string;
}

function resolveRouteMeta(pathname: string): RouteMeta {
  if (pathname === '/admin') {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Dashboard' }],
      title: 'Dashboard',
    };
  }
  if (pathname.startsWith('/admin/ai-studio')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'AI Article Studio' }],
      title: 'AI Article Studio',
    };
  }
  if (pathname === '/admin/articles/create') {
    return {
      breadcrumbs: [
        { label: 'Newsroom', href: '/admin' },
        { label: 'Articles', href: '/admin/articles' },
        { label: 'Write Manual Article' },
      ],
      title: 'Write Manual Article',
    };
  }
  if (pathname.match(/^\/admin\/articles\/[^/]+\/edit$/)) {
    return {
      breadcrumbs: [
        { label: 'Newsroom', href: '/admin' },
        { label: 'Articles', href: '/admin/articles' },
        { label: 'Article Editor' },
      ],
      title: 'Article Editor',
    };
  }
  if (pathname.match(/^\/admin\/articles\/[^/]+\/preview$/)) {
    return {
      breadcrumbs: [
        { label: 'Newsroom', href: '/admin' },
        { label: 'Articles', href: '/admin/articles' },
        { label: 'Preview' },
      ],
      title: 'Article Preview',
    };
  }
  if (pathname.match(/^\/admin\/articles\/[^/]+\/review$/)) {
    return {
      breadcrumbs: [
        { label: 'Newsroom', href: '/admin' },
        { label: 'Articles', href: '/admin/articles' },
        { label: 'Editorial Review' },
      ],
      title: 'Editorial Review',
    };
  }
  if (pathname.match(/^\/admin\/articles\/[^/]+\/publish$/)) {
    return {
      breadcrumbs: [
        { label: 'Newsroom', href: '/admin' },
        { label: 'Articles', href: '/admin/articles' },
        { label: 'Publishing Desk' },
      ],
      title: 'Publishing Desk',
    };
  }
  if (pathname.match(/^\/admin\/articles\/[^/]+\/revisions$/)) {
    return {
      breadcrumbs: [
        { label: 'Newsroom', href: '/admin' },
        { label: 'Articles', href: '/admin/articles' },
        { label: 'Revision History' },
      ],
      title: 'Revision History',
    };
  }
  if (pathname.startsWith('/admin/articles')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Articles' }],
      title: 'All Articles',
    };
  }
  if (pathname.startsWith('/admin/media')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Media' }],
      title: 'Media Library',
    };
  }
  if (pathname.startsWith('/admin/categories')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Categories' }],
      title: 'Categories',
    };
  }
  if (pathname.startsWith('/admin/tags')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Tags' }],
      title: 'Tags',
    };
  }
  if (pathname.startsWith('/admin/celebrities')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Celebrities' }],
      title: 'Celebrities',
    };
  }
  if (pathname.startsWith('/admin/authors')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Authors' }],
      title: 'Authors',
    };
  }
  if (pathname.startsWith('/admin/homepage')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Homepage Desk' }],
      title: 'Homepage Desk',
    };
  }
  if (pathname.startsWith('/admin/users')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Users & Roles' }],
      title: 'Users & Roles',
    };
  }
  if (pathname.startsWith('/admin/audit')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Audit Logs' }],
      title: 'Audit Logs',
    };
  }
  if (pathname.startsWith('/admin/settings')) {
    return {
      breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Settings' }],
      title: 'Settings',
    };
  }

  return {
    breadcrumbs: [{ label: 'Newsroom', href: '/admin' }, { label: 'Dashboard' }],
    title: 'Dashboard',
  };
}

export function AdminHeader({ breadcrumbs, title, onNewArticle }: AdminHeaderProps) {
  const pathname = usePathname() || '/admin';
  const meta = resolveRouteMeta(pathname);
  const resolvedBreadcrumbs = breadcrumbs || meta.breadcrumbs;
  const resolvedTitle = title || meta.title;

  const isAiStudio = pathname.startsWith('/admin/ai-studio');
  const isCreate = pathname === '/admin/articles/create';

  return (
    <header className="h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md px-6 flex items-center justify-between gap-4 sticky top-0 z-30 shrink-0 transition-colors">
      <div className="space-y-0.5 min-w-0">
        {/* Breadcrumbs */}
        <nav
          className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400 font-sans truncate"
          aria-label="Breadcrumb"
        >
          {resolvedBreadcrumbs.map((crumb, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <ChevronRight className="w-3 h-3 text-zinc-400 shrink-0" />}
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                  {crumb.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>

        <h1 className="text-base sm:text-lg font-bold font-serif text-zinc-950 dark:text-zinc-50 tracking-tight truncate">
          {resolvedTitle}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {!isAiStudio && (
          <Link href="/admin/ai-studio" className="hidden sm:inline-flex">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              <Sparkles className="w-3.5 h-3.5 text-rose-500" />
              <span>AI Studio</span>
            </Button>
          </Link>
        )}

        {onNewArticle ? (
          <Button variant="crimson" size="sm" onClick={onNewArticle} className="gap-1.5 text-xs">
            <Plus className="w-3.5 h-3.5" />
            <span>New Article</span>
          </Button>
        ) : (
          !isCreate && (
            <Link href="/admin/articles/create">
              <Button variant="crimson" size="sm" className="gap-1.5 text-xs">
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New Article</span>
                <span className="sm:hidden">New</span>
              </Button>
            </Link>
          )
        )}

        <Link
          href="/"
          target="_blank"
          title="View Live Public Website"
          className="p-2 rounded text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          aria-label="View live site"
        >
          <ExternalLink className="w-4 h-4" />
        </Link>

        <ThemeToggle />
      </div>
    </header>
  );
}
