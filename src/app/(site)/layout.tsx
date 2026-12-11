import { SiteFooter } from "@/components/site/footer";
import { SiteHeader } from "@/components/site/header";
import { JsonLd } from "@/components/site/json-ld";
import { buildGymJsonLd } from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { getSiteSettings } from "@/lib/data/public";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getSiteSettings();
  return (
    <>
      <a href="#main" className="sr-only z-50 bg-chalk px-4 py-2 text-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="pt-16">
        {children}
      </main>
      <SiteFooter settings={settings} />
      <JsonLd data={buildGymJsonLd(settings, siteUrl())} />
    </>
  );
}
