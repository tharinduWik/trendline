import type { ReactNode } from 'react';

export function PublicPageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative overflow-hidden border-b border-zinc-200 bg-zinc-950 text-white dark:border-zinc-800">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(225,29,72,0.34),_transparent_42%)]" />
      <div className="relative mx-auto max-w-7xl px-4 py-11 sm:py-16">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-300">{eyebrow}</p>
        <h1 className="mt-3 max-w-3xl font-headline text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-zinc-300 sm:text-lg">
          {description}
        </p>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </header>
  );
}
