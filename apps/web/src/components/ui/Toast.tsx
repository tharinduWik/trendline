import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

export interface ToastProps {
  type?: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: string;
  onDismiss?: () => void;
  className?: string;
}

export function Toast({ type = 'info', title, message, onDismiss, className = '' }: ToastProps) {
  const iconMap = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />,
  }[type];

  const borderStyles = {
    success:
      'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-100',
    error:
      'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-100',
    warning:
      'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-950 dark:text-amber-100',
    info: 'border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-100',
  }[type];

  return (
    <div
      className={`flex items-start gap-3 p-3.5 rounded-md border shadow-sm text-sm ${borderStyles} ${className}`}
      role="status"
    >
      {iconMap}
      <div className="flex-1">
        {title && <h4 className="font-semibold text-xs uppercase tracking-wide mb-0.5">{title}</h4>}
        <p className="text-xs leading-relaxed">{message}</p>
      </div>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="text-current opacity-60 hover:opacity-100 text-xs font-bold ml-2"
          aria-label="Dismiss notification"
        >
          &times;
        </button>
      )}
    </div>
  );
}
