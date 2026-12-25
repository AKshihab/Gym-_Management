import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/components/site/contact-form";
import { PageHeader } from "@/components/site/page-header";
import { Wrap } from "@/components/site/sections/section";
import { Skeleton } from "@/components/ui/states";
import { getActivePlans, getSiteImages, getSiteSettings } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Contact",
  description: "Visit, call or message Natural Fitness Gym to join or book a first session.",
};

export default async function ContactPage({ searchParams }: PageProps<"/contact">) {
  const [settings, media] = await Promise.all([getSiteSettings(), getSiteImages()]);
  return (
    <>
      <PageHeader title="Contact" intro="Send a message, call the front desk, or just walk in during opening hours." image={media.contact} />
      <section className="py-20 sm:py-28">
        <Wrap className="grid gap-14 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
          <div>
            <h2 className="heading text-3xl">Send a message</h2>
            <div className="mt-8">
              <Suspense fallback={<Skeleton className="h-96" />}>
                <PlanAwareForm searchParams={searchParams} />
              </Suspense>
            </div>
          </div>
          <div>
            <h2 className="heading text-3xl">Visit the gym</h2>
            <address className="mt-6 grid gap-4 not-italic">
              {settings.address ? <p className="text-lg text-chalk">{settings.address}</p> : null}
              {settings.phone ? (
                <a href={`tel:${settings.phone}`} className="text-lg text-chalk hover:underline">
                  {settings.phone}
                </a>
              ) : null}
              {settings.whatsapp_number ? (
                <a href={`https://wa.me/${settings.whatsapp_number.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="hover:text-chalk">
                  Message on WhatsApp
                </a>
              ) : null}
              {settings.email ? (
                <a href={`mailto:${settings.email}`} className="hover:text-chalk">
                  {settings.email}
                </a>
              ) : null}
              {settings.opening_hours ? <p className="text-smoke">{settings.opening_hours}</p> : null}
              {settings.contact_is_sample ? <p className="text-sm text-partial">Sample contact details, to be replaced by the gym.</p> : null}
            </address>
            {settings.map_query ? (
              <iframe
                title="Map to Natural Fitness Gym"
                src={`https://www.google.com/maps?q=${encodeURIComponent(settings.map_query)}&output=embed`}
                className="mt-8 aspect-[4/3] w-full border-0 grayscale"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            ) : null}
          </div>
        </Wrap>
      </section>
    </>
  );
}

async function PlanAwareForm({ searchParams }: { searchParams: PageProps<"/contact">["searchParams"] }) {
  const { plan } = await searchParams;
  let message = "";
  if (typeof plan === "string") {
    const chosen = (await getActivePlans()).find((p) => p.id === plan);
    if (chosen) message = `I'd like to join on the ${chosen.name} plan.`;
  }
  return <ContactForm defaultMessage={message} />;
}
