import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[1440px] flex-col justify-center px-5 py-24 sm:px-8">
      <p className="font-semibold uppercase tracking-[0.18em] text-ash">Natural Fitness Gym</p>
      <h1 className="display mt-4 text-7xl sm:text-9xl">Page not found</h1>
      <p className="mt-5 max-w-xl text-lg">The link may be old or mistyped. Start from the homepage or see our membership plans.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          Go to the homepage
        </Link>
        <Link href="/membership" className={buttonVariants({ variant: "outline", size: "lg" })}>
          See membership plans
        </Link>
      </div>
    </main>
  );
}
