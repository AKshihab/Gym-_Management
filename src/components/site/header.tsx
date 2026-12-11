import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-white/5 bg-ink/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" className="heading shrink-0 text-lg uppercase tracking-wide text-chalk">
          Natural Fitness Gym
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks className="flex items-center gap-6 text-[15px] text-ash" />
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/portal/login" className="hidden text-[15px] text-ash hover:text-chalk lg:inline">
            Member login
          </Link>
          <Link href="/contact" className={buttonVariants({ size: "sm", className: "hidden sm:inline-flex lg:ml-4" })}>
            Join Now
          </Link>
          <MobileNav />
        </div>
      </div>
    </header>
  );
}
