"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { buttonVariants } from "@/components/ui/button";
import { NavLinks } from "./nav-links";

/** Full-screen native dialog. Escape closes it natively; following a link closes it too. */
export function MobileNav() {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();
  return (
    <>
      <button
        type="button"
        className="grid size-10 place-items-center text-chalk lg:hidden"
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
        <div className="flex h-full flex-col px-6 pb-10 pt-4">
          <div className="flex h-12 items-center justify-between">
            <span className="text-sm font-bold uppercase tracking-wider">Natural Fitness Gym</span>
            <button type="button" className="grid size-10 place-items-center" aria-label="Close menu" onClick={close}>
              <X className="size-6" />
            </button>
          </div>
          <NavLinks
            className="mt-8 flex flex-col gap-1"
            linkClassName="display block py-1 text-[3.25rem] text-ash"
            onNavigate={close}
          />
          <div className="mt-auto flex flex-col gap-3">
            <Link href="/contact" onClick={close} className={buttonVariants({ size: "lg" })}>
              Join Now
            </Link>
            <Link href="/portal/login" onClick={close} className={buttonVariants({ variant: "outline", size: "lg" })}>
              Member login
            </Link>
          </div>
        </div>
      </dialog>
    </>
  );
}
