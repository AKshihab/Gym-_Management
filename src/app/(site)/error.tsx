"use client";

import { Wrap } from "@/components/site/sections/section";
import { Button } from "@/components/ui/button";

export default function SiteError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <section className="flex min-h-[60vh] flex-col justify-center py-24">
      <Wrap>
        <h1 className="display text-6xl sm:text-8xl">This page didn&apos;t load</h1>
        <p className="mt-5 max-w-xl text-lg">We couldn&apos;t reach the gym&apos;s data just now. Check your connection, then try again.</p>
        <div className="mt-8">
          <Button size="lg" className="text-white hover:bg-red-deep" onClick={() => retry()}>
            Try again
          </Button>
        </div>
      </Wrap>
    </section>
  );
}
