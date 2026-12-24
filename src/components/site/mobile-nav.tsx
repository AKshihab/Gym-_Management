"use client";

import { ClipboardList, Dumbbell, House, IdCard, Images, Info, Menu, Phone, Users, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { NAV } from "@/content/site";
import { cn } from "@/lib/utils";
import { BrandMark } from "./brand-mark";
import { ctaVariants } from "./cta";
import { isActivePath } from "./nav-links";

const MENU_ICONS: Record<(typeof NAV)[number]["href"], LucideIcon> = {
  "/": House,
  "/about": Info,
  "/facilities": Dumbbell,
  "/membership": IdCard,
  "/trainers": Users,
  "/programs": ClipboardList,
  "/gallery": Images,
  "/contact": Phone,
};

/** Full-screen native dialog. Escape closes it natively; following a link closes it too. */
export function MobileNav() {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const close = () => dialog.current?.close();
  return (
    <>
      <button
        type="button"
        className="grid size-11 place-items-center text-chalk lg:hidden"
        aria-label="Open menu"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
      >
        <Menu className="size-6" />
      </button>
      <dialog
        ref={dialog}
        aria-label="Site menu"
        className="dialog-slide m-0 h-dvh max-h-none w-screen max-w-none bg-ink p-0 text-chalk backdrop:bg-ink"
      >
        <div className="flex min-h-full flex-col px-5 pb-8 pt-[13px]">
          <div className="flex min-h-12 items-center justify-between">
            <BrandMark />
            <button type="button" className="grid size-11 place-items-center" aria-label="Close menu" onClick={close}>
              <X className="size-6" />
            </button>
          </div>
          <nav aria-label="Site">
            <ul className="my-7 flex flex-col gap-0.5">
              {NAV.map(({ href, label }) => {
                const active = isActivePath(pathname, href);
                const Icon = MENU_ICONS[href];
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-12 items-center gap-3 rounded-xs px-3 text-base transition-colors",
                        active ? "bg-iron text-chalk" : "text-ash hover:bg-iron/60 hover:text-chalk",
                      )}
                    >
                      {active ? <span className="absolute inset-y-2 left-0 w-[3px] rounded-full bg-red" aria-hidden /> : null}
                      <Icon className="size-5 shrink-0" aria-hidden />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-auto flex flex-col gap-3">
            <Link href="/contact" onClick={close} className={ctaVariants()}>
              Join Now
            </Link>
            <Link href="/portal/login" onClick={close} className={ctaVariants({ variant: "outline" })}>
              Member login
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
