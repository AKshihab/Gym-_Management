import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { LoginShell } from "@/components/auth/login-shell";
import { Skeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Staff sign in", robots: { index: false } };

export default function StaffLoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <LoginShell title="Staff sign in" intro="For gym admins and trainers. Members sign in on the member portal.">
      <Suspense fallback={<Skeleton className="h-64" />}>
        <LoginForm audience="staff" searchParams={searchParams} />
      </Suspense>
    </LoginShell>
  );
}
