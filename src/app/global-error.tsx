"use client";

import "./globals.css";

export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body className="grid min-h-dvh place-items-center bg-ink p-8 text-ash">
        <main className="max-w-lg">
          <h1 className="text-4xl font-extrabold text-chalk">Something went wrong</h1>
          <p className="mt-4">The page failed to load. Try again, and if it keeps happening, come back in a few minutes.</p>
          <button type="button" onClick={() => retry()} className="mt-6 h-11 rounded-xs bg-red px-6 font-semibold text-chalk">
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
