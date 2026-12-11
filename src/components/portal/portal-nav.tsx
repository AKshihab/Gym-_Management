"use client";

import { CalendarCheck, CreditCard, Dumbbell, Home, UserCircle } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/portal", label: "Home", icon: Home },
  { href: "/portal/payments", label: "Payments", icon: CreditCard },
  { href: "/portal/attendance", label: "Visits", icon: CalendarCheck },
  { href: "/portal/workout", label: "Workout", icon: Dumbbell },
  { href: "/portal/profile", label: "Profile", icon: UserCircle },
] as const;

/** Tabs under the header on wide screens; a bottom bar on phones, where members mostly are. */
export function PortalNav() {
  const pathname = usePathname();
  const active = (href: string) => (href === "/portal" ? pathname === "/portal" : pathname.startsWith(href));
  return (
    <>
      <nav aria-label="Portal" className="hidden border-b border-iron sm:block">
        <div className="mx-auto flex max-w-5xl gap-1 px-6">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined} className={cn("-mb-px border-b-2 px-3 py-3 text-sm font-semibold transition-colors", active(l.href) ? "border-red text-chalk" : "border-transparent text-smoke hover:text-chalk")}>
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
      <nav aria-label="Portal" className="fixed inset-x-0 bottom-0 z-30 border-t border-iron bg-coal/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden">
        <ul className="grid grid-cols-5">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link href={l.href} aria-current={active(l.href) ? "page" : undefined} className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold", active(l.href) ? "text-chalk" : "text-smoke")}>
                <l.icon className={cn("size-5", active(l.href) && "text-red")} aria-hidden />
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
