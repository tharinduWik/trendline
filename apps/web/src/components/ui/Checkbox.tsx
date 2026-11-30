import React from 'react';

export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}

export function Checkbox({ label, className = '', id, ...props }: CheckboxProps) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <label htmlFor={inputId} className="inline-flex items-center gap-2 cursor-pointer select-none">
      <input
        type="checkbox"
        id={inputId}
        className={`w-4 h-4 rounded border-zinc-300 dark:border-zinc-700 text-rose-600 focus:ring-rose-500 bg-white dark:bg-zinc-900 transition-colors ${className}`}
        {...props}
      />
      {label && (
        <span className="text-xs text-zinc-700 dark:text-zinc-300 font-medium">{label}</span>
      )}
    </label>
  );
}
