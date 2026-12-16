import { cacheLife } from "next/cache";
import { Barlow_Condensed, DM_Sans } from "next/font/google";
import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { JsonLd } from "@/components/site/json-ld";
import { buildGymJsonLd } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { getSiteSettings } from "@/lib/data/public";
import { cn } from "@/lib/utils";

const barlow = Barlow_Condensed({ subsets: ["latin"], weight: ["700", "800", "900"], variable: "--font-barlow", display: "swap" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });

/** Cached because prerendering does not allow an uncached clock read. */
async function copyrightYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const [settings, year] = await Promise.all([getSiteSettings(), copyrightYear()]);
  return (
    <div className={cn("site", barlow.variable, dmSans.variable)}>
      <a href="#main" className="sr-only z-50 bg-chalk px-4 py-2 text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="pt-(--site-header)">
        {children}
      </main>
      <SiteFooter settings={settings} year={year} />
      <JsonLd data={buildGymJsonLd(settings, siteUrl())} />
    </div>
  );
}
