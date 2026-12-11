import Link from "next/link";
import type { ReactNode } from "react";

/** Photo on the left half, form on the right. The photo arrives with the image manifest (Task 5). */
export function LoginShell({ title, intro, photo, children }: { title: string; intro: string; photo?: ReactNode; children: ReactNode }) {
  return (
    <main className="grid min-h-dvh bg-ink lg:grid-cols-2">
      <div className="relative hidden bg-coal lg:block">{photo}</div>
      <div className="flex flex-col justify-center px-6 py-16 sm:px-12 lg:px-20">
        <div className="w-full max-w-sm">
          <Link href="/" className="text-sm font-bold uppercase tracking-wider text-chalk">
            Natural Fitness Gym
          </Link>
          <h1 className="mt-10 text-3xl font-extrabold text-chalk">{title}</h1>
          <p className="mt-2 text-ash">{intro}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </main>
  );
}
