'use client';
export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 text-center">
      <h1 className="font-headline text-4xl font-bold">The public edition could not load</h1>
      <p className="mt-4 text-zinc-600 dark:text-zinc-300">
        No private or draft content has been substituted.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded bg-rose-600 px-5 py-3 font-bold text-white"
      >
        Try again
      </button>
    </main>
  );
}
