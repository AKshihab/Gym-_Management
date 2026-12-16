import { Clock3, Mail, MapPin, Phone, Share2, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { NAV } from "@/content/site";
import type { SiteSettings } from "@/lib/data/public";
import { DEVELOPER_CREDIT } from "@/lib/site";
import { BrandMark } from "./brand-mark";
import { Wrap } from "./sections/section";

const LINKS = [...NAV, { href: "/portal/login", label: "Member login" }, { href: "/login", label: "Admin login" }];

function ContactRow({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-1 size-4 shrink-0 text-red" aria-hidden />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function SiteFooter({ settings, year }: { settings: SiteSettings; year: number }) {
  const socials = [
    { label: "Facebook", href: settings.facebook_url },
    { label: "Instagram", href: settings.instagram_url },
    { label: "YouTube", href: settings.youtube_url },
  ].filter((s): s is { label: string; href: string } => Boolean(s.href));

  const hasContact = Boolean(settings.phone || settings.address || settings.email || settings.opening_hours || socials.length);

  return (
    <footer className="border-t border-white/10 bg-ink pt-16">
      <Wrap className="grid gap-12 pb-12 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr]">
        <div className="md:col-span-2 lg:col-span-1">
          <BrandMark size="lg" />
          <p className="mt-5 text-xs uppercase tracking-[2px] text-smoke">Train hard. Stay natural.</p>
        </div>
        <div>
          <h2 className="font-display text-lg font-bold uppercase tracking-wide">Get in touch</h2>
          <address className="mt-5 flex flex-col gap-3 text-sm not-italic text-ash">
            {!hasContact ? (
              <Link href="/contact" className="hover:text-chalk">
                Send us a message
              </Link>
            ) : null}
            {settings.phone ? (
              <ContactRow icon={Phone}>
                <a href={`tel:${settings.phone}`} className="hover:text-chalk">
                  {settings.phone}
                </a>
              </ContactRow>
            ) : null}
            {settings.address ? <ContactRow icon={MapPin}>{settings.address}</ContactRow> : null}
            {settings.email ? (
              <ContactRow icon={Mail}>
                <a href={`mailto:${settings.email}`} className="hover:text-chalk">
                  {settings.email}
                </a>
              </ContactRow>
            ) : null}
            {settings.opening_hours ? <ContactRow icon={Clock3}>{settings.opening_hours}</ContactRow> : null}
            {socials.length ? (
              <ContactRow icon={Share2}>
                <span className="flex flex-wrap gap-x-4 gap-y-1">
                  {socials.map((s) => (
                    <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-chalk">
                      {s.label}
                    </a>
                  ))}
                </span>
              </ContactRow>
            ) : null}
          </address>
          {hasContact && settings.contact_is_sample ? <p className="mt-4 text-xs text-smoke">Sample contact details, to be replaced by the gym.</p> : null}
        </div>
        <nav aria-label="Footer">
          <h2 className="font-display text-lg font-bold uppercase tracking-wide">Quick links</h2>
          <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {LINKS.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-ash transition-colors hover:text-chalk">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Wrap>
      <Wrap>
        <div className="flex flex-col justify-between gap-2 border-t border-white/10 py-5 text-xs text-smoke sm:flex-row">
          <p>{`© ${year} Natural Fitness Gym. All rights reserved.`}</p>
          <p className="uppercase tracking-wide">Train hard. Stay natural.</p>
        </div>
      </Wrap>
      <p className="px-5 pb-6 text-center text-sm text-smoke">
        {DEVELOPER_CREDIT.text}{" "}
        <a href={DEVELOPER_CREDIT.url} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-chalk">
          {DEVELOPER_CREDIT.name}
        </a>
      </p>
    </footer>
  );
}
