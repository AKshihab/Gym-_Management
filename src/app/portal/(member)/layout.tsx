import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/(auth)/actions";
import { PortalNav } from "@/components/portal/portal-nav";
import { WebsiteLink } from "@/components/portal/website-link";
import { Notice, PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";

export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <div className="min-h-dvh bg-ink pb-20 sm:pb-0">
      <header className="border-b border-iron bg-coal">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/portal" className="heading text-xl text-chalk">Natural Fitness</Link>
          <Suspense fallback={null}>
            <Who />
          </Suspense>
        </div>
      </header>
      <PortalNav />
      <main id="main" className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <Suspense fallback={<PanelSkeleton rows={6} />}>
          <Gate>{children}</Gate>
        </Suspense>
      </main>
    </div>
  );
}

async function Who() {
  const session = await requireRole(["member"], "/portal/login");
  return (
    <div className="flex items-center gap-3">
      <span className="hidden max-w-48 truncate text-sm text-ash sm:inline">{session.fullName}</span>
      <WebsiteLink />
      <form action={signOut}>
        <button type="submit" className="h-9 rounded-xs border border-steel px-3 text-sm font-semibold text-ash hover:border-smoke hover:text-chalk">Log out</button>
      </form>
    </div>
  );
}

/** Members whose login isn't linked to a member record yet see a short explanation instead of empty pages. */
async function Gate({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["member"], "/portal/login");
  if (!session.memberId) return <Notice tone="warn">Your login isn&apos;t linked to a member profile yet. Ask the front desk to link it.</Notice>;
  return children;
}
