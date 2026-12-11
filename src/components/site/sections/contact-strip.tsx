import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import type { SiteSettings } from "@/lib/data/public";
import { Wrap } from "./section";

export function ContactStrip({ settings }: { settings: SiteSettings }) {
  return (
    <section aria-labelledby="visit-title" className="bg-red py-16 text-chalk">
      <Wrap className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <h2 id="visit-title" className="display text-6xl sm:text-7xl">
            Come in for a first session
          </h2>
          <dl className="mt-6 grid gap-x-10 gap-y-3 text-chalk/90 sm:grid-cols-3">
            {settings.address ? (
              <div>
                <dt className="text-sm text-chalk/70">Address</dt>
                <dd>{settings.address}</dd>
              </div>
            ) : null}
            {settings.phone ? (
              <div>
                <dt className="text-sm text-chalk/70">Phone</dt>
                <dd>
                  <a href={`tel:${settings.phone}`} className="underline-offset-4 hover:underline">
                    {settings.phone}
                  </a>
                </dd>
              </div>
            ) : null}
            {settings.opening_hours ? (
              <div>
                <dt className="text-sm text-chalk/70">Hours</dt>
                <dd>{settings.opening_hours}</dd>
              </div>
            ) : null}
          </dl>
          {settings.contact_is_sample ? <p className="mt-4 text-sm text-chalk/75">Sample contact details, to be replaced by the gym.</p> : null}
        </div>
        <Link href="/contact" className={buttonVariants({ variant: "secondary", size: "lg" })}>
          Join Now
        </Link>
      </Wrap>
    </section>
  );
}
