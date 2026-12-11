import { Suspense } from "react";
import { Sidebar } from "@/components/admin/sidebar";
import { Topbar } from "@/components/admin/topbar";
import { Skeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

async function AdminFrame({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["admin", "trainer"]);
  return (
    <div className="flex min-h-dvh bg-ink">
      <Sidebar role={session.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar role={session.role} name={session.fullName} />
        <main id="main" className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}

function ShellSkeleton() {
  return (
    <div className="flex min-h-dvh bg-ink">
      <div className="hidden w-64 border-r border-iron bg-coal lg:block" />
      <div className="flex-1 p-6">
        <Skeleton className="h-8 w-56" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    </div>
  );
}
