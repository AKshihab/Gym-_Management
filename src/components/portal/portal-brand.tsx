import Link from "next/link";

/** The gym name in the portal header. It takes the member to the public site; they stay signed in. */
export function PortalBrand() {
  return (
    <Link href="/" className="heading text-xl text-chalk">Natural Fitness</Link>
  );
}
