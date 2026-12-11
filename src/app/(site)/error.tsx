"use client";

import { Button } from "@/components/ui/button";

export default function SiteError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-[1440px] flex-col justify-center px-5 py-24 sm:px-8">
      <h1 className="display text-6xl sm:text-8xl">This page didn&apos;t load</h1>
      <p className="mt-5 max-w-xl text-lg">We couldn&apos;t reach the gym&apos;s data just now. Check your connection, then try again.</p>
      <div className="mt-8">
        <Button size="lg" onClick={() => retry()}>
          Try again
        </Button>
      </div>
    </section>
  );
}
