import Link from "next/link";
import { NAV } from "@/content/site";
import type { SiteSettings } from "@/lib/data/public";
import { DEVELOPER_CREDIT } from "@/lib/site";

export function SiteFooter({ settings }: { settings: SiteSettings }) {
  const socials = [
    { label: "Facebook", href: settings.facebook_url },
    { label: "Instagram", href: settings.instagram_url },
    { label: "YouTube", href: settings.youtube_url },
  ].filter((s): s is { label: string; href: string } => Boolean(s.href));

  return (
    <footer className="border-t border-iron bg-ink">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="display text-5xl text-chalk">Natural Fitness Gym</p>
          <p className="mt-3 font-semibold uppercase tracking-wide text-ash">Train hard. Stay natural.</p>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-2 text-[15px]">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-ash hover:text-chalk">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/portal/login" className="text-ash hover:text-chalk">
                Member login
              </Link>
            </li>
          </ul>
        </nav>
        <address className="flex flex-col gap-1.5 text-[15px] not-italic text-ash">
          {settings.address ? <span>{settings.address}</span> : null}
          {settings.phone ? (
            <a href={`tel:${settings.phone}`} className="hover:text-chalk">
              {settings.phone}
            </a>
          ) : null}
          {settings.email ? (
            <a href={`mailto:${settings.email}`} className="hover:text-chalk">
              {settings.email}
            </a>
          ) : null}
          {settings.opening_hours ? <span className="text-smoke">{settings.opening_hours}</span> : null}
          {socials.length ? (
            <span className="mt-2 flex gap-4">
              {socials.map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="hover:text-chalk">
                  {s.label}
                </a>
              ))}
            </span>
          ) : null}
        </address>
      </div>
      <p className="border-t border-iron px-5 py-5 text-center text-sm text-smoke">
        {DEVELOPER_CREDIT.text}{" "}
        <a href={DEVELOPER_CREDIT.url} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-chalk">
          {DEVELOPER_CREDIT.name}
        </a>
      </p>
    </footer>
  );
}
