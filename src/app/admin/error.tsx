"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="heading text-3xl">This page didn&apos;t load</h1>
      <p className="mt-3 text-ash">The dashboard couldn&apos;t read its data. Check your connection, then try again. If it keeps failing, sign out and back in.</p>
      {error.digest ? <p className="mt-2 text-xs text-smoke">Reference: {error.digest}</p> : null}
      <Button className="mt-6" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
