import React from 'react';
import type { ArticleStatus } from '@trendline/shared';

export interface WorkflowStatusBadgeProps {
  status: ArticleStatus | string;
}

export function WorkflowStatusBadge({ status }: WorkflowStatusBadgeProps) {
  const styles: Record<string, { label: string; class: string }> = {
    DISCOVERED: {
      label: 'Discovered',
      class:
        'bg-zinc-100 text-zinc-700 border-zinc-300 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700',
    },
    RESEARCHING: {
      label: 'Researching',
      class:
        'bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
    },
    DRAFT: {
      label: 'Draft',
      class:
        'bg-zinc-200 text-zinc-800 border-zinc-400 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700',
    },
    PENDING_REVIEW: {
      label: 'Pending Review',
      class:
        'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 font-bold',
    },
    CHANGES_REQUIRED: {
      label: 'Changes Req.',
      class:
        'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800',
    },
    APPROVED: {
      label: 'Approved',
      class:
        'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    },
    SCHEDULED: {
      label: 'Scheduled',
      class:
        'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800',
    },
    PUBLISHED: {
      label: 'Published',
      class:
        'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 font-bold',
    },
    REJECTED: {
      label: 'Rejected',
      class:
        'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
    },
    ARCHIVED: {
      label: 'Archived',
      class:
        'bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-900 dark:text-zinc-500 dark:border-zinc-800',
    },
  };

  const item = styles[status] || {
    label: status,
    class: 'bg-zinc-100 text-zinc-700 border-zinc-300',
  };

  return (
    <span
      className={`inline-flex items-center text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${item.class}`}
    >
      {item.label}
    </span>
  );
}
