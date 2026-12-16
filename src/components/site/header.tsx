import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { HEADER_NAV } from "@/content/site";
import { BrandMark } from "./brand-mark";
import { ctaVariants } from "./cta";
import { MobileNav } from "./mobile-nav";
import { NavLinks } from "./nav-links";
import { Wrap } from "./sections/section";

export function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 h-(--site-header) border-b border-white/12 bg-ink/65 backdrop-blur-[14px]">
      <Wrap className="flex h-full items-center justify-between gap-6">
        <Link href="/" aria-label="Natural Fitness Gym" className="shrink-0">
          <BrandMark />
        </Link>
        <nav aria-label="Main" className="hidden lg:block">
          <NavLinks items={HEADER_NAV} className="flex items-center gap-7 text-sm font-semibold text-ash" />
        </nav>
        <div className="flex items-center gap-2 lg:gap-5">
          <Link href="/portal/login" className="hidden text-sm font-bold text-ash transition-colors hover:text-chalk lg:inline">
            Member login
          </Link>
          <Link href="/contact" className={ctaVariants({ size: "sm", className: "hidden sm:inline-flex" })}>
            Join Now
            <ArrowUpRight aria-hidden />
          </Link>
          <MobileNav />
        </div>
      </Wrap>
    </header>
  );
}
