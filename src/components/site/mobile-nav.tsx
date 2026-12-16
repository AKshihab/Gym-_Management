"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { BrandMark } from "./brand-mark";
import { ctaVariants } from "./cta";
import { NavLinks } from "./nav-links";

/** Full-screen native dialog. Escape closes it natively; following a link closes it too. */
export function MobileNav() {
  const dialog = useRef<HTMLDialogElement>(null);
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
          <NavLinks
            className="my-7 flex flex-col gap-1"
            linkClassName="display block py-1 text-[2.75rem] text-ash"
            onNavigate={close}
          />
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
