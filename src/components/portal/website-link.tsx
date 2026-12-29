import { House } from "lucide-react";
import Link from "next/link";

/** Takes a member from the portal to the public site. They stay signed in. */
export function WebsiteLink() {
  return (
    <Link
      href="/"
      className="inline-flex h-9 items-center gap-1.5 rounded-xs border border-steel px-3 text-sm font-semibold text-ash hover:border-smoke hover:text-chalk"
    >
      <House className="size-4" aria-hidden />
      <span className="sr-only sm:not-sr-only">Website</span>
    </Link>
  );
}
