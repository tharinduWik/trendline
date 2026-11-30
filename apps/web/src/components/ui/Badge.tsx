import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?:
    | 'default'
    | 'secondary'
    | 'outline'
    | 'crimson'
    | 'gold'
    | 'breaking'
    | 'category'
    | 'success'
    | 'warning';
  size?: 'sm' | 'md';
}

export function Badge({
  className = '',
  variant = 'default',
  size = 'md',
  children,
  ...props
}: BadgeProps) {
  const baseStyles = 'inline-flex items-center font-bold tracking-wider uppercase select-none';

  const sizeStyles = {
    sm: 'text-[9px] px-1.5 py-0.5 rounded-sm',
    md: 'text-[10px] px-2 py-0.5 rounded',
  }[size];

  const variantStyles = {
    default: 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900',
    secondary: 'bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200',
    outline: 'border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300',
    crimson: 'bg-rose-600 text-white font-black',
    gold: 'bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700 font-extrabold',
    breaking: 'bg-red-600 text-white animate-pulse font-black tracking-widest',
    category:
      'bg-zinc-950 text-white dark:bg-zinc-800 dark:text-zinc-100 hover:bg-rose-600 transition-colors cursor-pointer',
    success:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800',
    warning:
      'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300 dark:border-amber-800',
  }[variant];

  return (
    <span className={`${baseStyles} ${sizeStyles} ${variantStyles} ${className}`} {...props}>
      {children}
    </span>
  );
}
