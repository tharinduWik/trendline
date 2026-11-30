import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = 'Something went wrong',
  message = 'We encountered an unexpected error while loading this content.',
  onRetry,
  className = '',
}: ErrorStateProps) {
  return (
    <div
      className={`p-6 rounded-lg border border-red-200 dark:border-red-950/80 bg-red-50/50 dark:bg-red-950/20 text-center space-y-3 ${className}`}
      role="alert"
    >
      <AlertTriangle className="w-8 h-8 text-rose-600 dark:text-rose-400 mx-auto" />
      <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 font-serif">{title}</h4>
      <p className="text-xs text-zinc-600 dark:text-zinc-400 max-w-sm mx-auto leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-2 inline-flex items-center gap-1.5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Try Again</span>
        </Button>
      )}
    </div>
  );
}
