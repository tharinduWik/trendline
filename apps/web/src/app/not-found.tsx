import Link from 'next/link';
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-600">404</p>
      <h1 className="mt-3 font-headline text-5xl font-bold">This page is not published</h1>
      <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-300">
        The story or taxonomy may be unavailable, inactive, unpublished, or moved.
      </p>
      <Link href="/" className="mt-6 rounded bg-rose-600 px-5 py-3 font-bold text-white">
        Return to the front page
      </Link>
    </main>
  );
}
