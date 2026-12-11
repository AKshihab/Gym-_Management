import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { LoginShell } from "@/components/auth/login-shell";
import { Skeleton } from "@/components/ui/states";

export const metadata: Metadata = { title: "Member sign in", robots: { index: false } };

export default function MemberLoginPage({ searchParams }: PageProps<"/portal/login">) {
  return (
    <LoginShell title="Member sign in" intro="Use the email and password the front desk gave you.">
      <Suspense fallback={<Skeleton className="h-64" />}>
        <LoginForm audience="member" searchParams={searchParams} />
      </Suspense>
    </LoginShell>
  );
}
