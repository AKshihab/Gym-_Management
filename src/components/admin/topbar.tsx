"use client";

import { LogOut, UserCircle } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { signOut } from "@/app/(auth)/actions";
import { ADMIN_NAV, type AppRole } from "@/lib/auth/access";
import { SidebarDrawer } from "./sidebar";

function titleFor(pathname: string) {
  if (pathname.startsWith("/admin/activity")) return "Activity log";
  const match = [...ADMIN_NAV].sort((a, b) => b.href.length - a.href.length).find((i) => pathname === i.href || pathname.startsWith(i.href + "/"));
  return match?.label ?? "Dashboard";
}

export function Topbar({ role, name, bell }: { role: AppRole; name: string; bell?: ReactNode }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-iron bg-ink/90 px-4 backdrop-blur-md sm:px-6">
      <SidebarDrawer role={role} />
      <p className="heading truncate text-xl text-chalk">{titleFor(pathname)}</p>
      <div className="ml-auto flex items-center gap-2">
        {bell}
        <details className="relative">
          <summary className="flex h-10 cursor-pointer list-none items-center gap-2 rounded-xs px-2 text-ash hover:bg-iron hover:text-chalk [&::-webkit-details-marker]:hidden">
            <UserCircle className="size-5" aria-hidden />
            <span className="hidden max-w-40 truncate text-sm sm:inline">{name}</span>
            <span className="sr-only">Account menu</span>
          </summary>
          <div className="absolute right-0 top-11 w-56 rounded-panel border border-iron bg-coal p-1.5 shadow-xl">
            <p className="px-3 py-2 text-sm">
              <span className="block truncate font-semibold text-chalk">{name}</span>
              <span className="text-smoke">{role === "admin" ? "Admin" : "Trainer"}</span>
            </p>
            <Link href="/admin/profile" className="flex h-9 items-center gap-2 rounded-xs px-3 text-sm text-ash hover:bg-iron hover:text-chalk">
              <UserCircle className="size-4" aria-hidden /> Profile
            </Link>
            <form action={signOut}>
              <button type="submit" className="flex h-9 w-full items-center gap-2 rounded-xs px-3 text-sm text-ash hover:bg-iron hover:text-chalk">
                <LogOut className="size-4" aria-hidden /> Log out
              </button>
            </form>
          </div>
        </details>
      </div>
    </header>
  );
}
