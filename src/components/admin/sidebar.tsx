"use client";

import { House, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { ADMIN_NAV, type AppRole } from "@/lib/auth/access";
import { cn } from "@/lib/utils";

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/");
}

function NavList({ role, onNavigate }: { role: AppRole; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="flex flex-col gap-0.5">
      {ADMIN_NAV.filter((item) => item.roles.includes(role)).map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex h-10 items-center gap-3 rounded-xs px-3 text-[15px] transition-colors",
                active ? "bg-iron text-chalk" : "text-ash hover:bg-iron/60 hover:text-chalk",
              )}
            >
              {active ? <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-red" aria-hidden /> : null}
              <Icon className="size-4 shrink-0" aria-hidden />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Brand() {
  return (
    <Link href="/admin" className="heading block px-3 text-lg uppercase tracking-wide text-chalk">
      Natural Fitness
    </Link>
  );
}

/** Takes staff from the dashboard back to the public site. */
function HomeLink() {
  return (
    <Link
      href="/"
      aria-label="Go to website"
      title="Go to website"
      className="grid size-10 shrink-0 place-items-center rounded-xs text-ash transition-colors hover:bg-iron/60 hover:text-chalk"
    >
      <House className="size-5" aria-hidden />
    </Link>
  );
}

/** Fixed sidebar on wide screens; a drawer below 1024px. */
export function Sidebar({ role }: { role: AppRole }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 border-r border-iron bg-coal px-3 py-5 lg:flex">
      <div className="flex items-center justify-between">
        <Brand />
        <HomeLink />
      </div>
      <nav aria-label="Dashboard" className="flex-1 overflow-y-auto">
        <NavList role={role} />
      </nav>
    </aside>
  );
}

export function SidebarDrawer({ role }: { role: AppRole }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button type="button" className="grid size-10 place-items-center text-chalk lg:hidden" aria-label="Open menu" onClick={() => dialog.current?.showModal()}>
        <Menu className="size-5" />
      </button>
      <dialog
        ref={dialog}
        aria-label="Dashboard menu"
        onClick={(e) => e.target === dialog.current && close()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] bg-coal p-0 text-chalk backdrop:bg-ink/70"
      >
        <div className="flex h-full flex-col gap-6 px-3 py-4">
          <div className="flex items-center justify-between">
            <Brand />
            <div className="flex items-center">
              <HomeLink />
              <button type="button" className="grid size-10 place-items-center" aria-label="Close menu" onClick={close}>
                <X className="size-5" />
              </button>
            </div>
          </div>
          <nav aria-label="Dashboard" className="flex-1 overflow-y-auto">
            <NavList role={role} onNavigate={close} />
          </nav>
        </div>
      </dialog>
    </>
  );
}
