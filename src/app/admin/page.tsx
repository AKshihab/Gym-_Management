import { Suspense } from "react";
import { signOut } from "@/app/(auth)/actions";
import { PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";

// Placeholder until the admin shell (Task 8).
export default function AdminHome() {
  return (
    <main className="min-h-dvh bg-ink p-8 text-chalk">
      <Suspense fallback={<PanelSkeleton />}>
        <Greeting />
      </Suspense>
    </main>
  );
}

async function Greeting() {
  const session = await requireRole(["admin", "trainer"]);
  return (
    <div className="flex items-center gap-4">
      <h1 className="text-2xl font-extrabold">Signed in as {session.fullName}</h1>
      <form action={signOut}>
        <button className="text-sm text-ash underline">Sign out</button>
      </form>
    </div>
  );
}
