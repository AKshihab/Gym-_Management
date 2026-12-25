import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/admin-page";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { GalleryItemForm, GalleryUploadForm, GalleryVideoForm } from "@/components/admin/gallery-manager";
import { MessagesInbox } from "@/components/admin/messages-inbox";
import { HeroVideoPanel, SitePhotoCard } from "@/components/admin/site-photos";
import { ContactSettingsForm, GeneralSettingsForm, JoiningFeeForm } from "@/components/admin/settings-forms";
import { TestimonialForm } from "@/components/admin/testimonial-form";
import { Badge } from "@/components/ui/badge";
import { Panel, PanelBody, PanelHeader } from "@/components/ui/panel";
import { EmptyState, PanelSkeleton } from "@/components/ui/states";
import { requireRole } from "@/lib/auth/session";
import { SITE_SLOTS, type SiteSlot } from "@/content/site-slots";
import { getAdminSettings, listGalleryAdmin, listMessages, listSiteMedia, listTestimonialsAdmin, unhandledMessageCount } from "@/lib/data/admin/settings";
import { formatBDT } from "@/lib/format";
import { cn } from "@/lib/utils";
import { GALLERY_CATEGORY_LABEL } from "@/lib/validation/schemas";
import {
  addGalleryVideo,
  deleteGalleryImage,
  deleteTestimonial,
  saveContactSettings,
  saveGeneralSettings,
  saveJoiningFee,
  saveTestimonial,
  updateGalleryImage,
  uploadGalleryImage,
} from "./actions";
import { removeHeroVideo, resetSitePhoto, saveHeroVideo, saveSitePhoto, startHeroVideoUpload } from "./media-actions";

const TABS = [
  { key: "text", label: "Website text" },
  { key: "photos", label: "Site photos" },
  { key: "contact", label: "Contact & social" },
  { key: "fees", label: "Fees" },
  { key: "testimonials", label: "Testimonials" },
  { key: "gallery", label: "Gallery" },
  { key: "messages", label: "Messages" },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function SettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  return (
    <AdminPage title="Website settings" description="What visitors see on the public website.">
      <Suspense fallback={<PanelSkeleton rows={8} />}>
        <Settings searchParams={searchParams} />
      </Suspense>
    </AdminPage>
  );
}

async function Settings({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireRole(["admin"]);
  const sp = await searchParams;
  const tab: Tab = TABS.some((t) => t.key === sp.tab) ? (sp.tab as Tab) : "text";
  const open = await unhandledMessageCount();
  return (
    <>
      <nav aria-label="Settings sections" className="flex gap-1 overflow-x-auto border-b border-iron">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={t.key === "text" ? "/admin/settings" : `/admin/settings?tab=${t.key}`}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn("-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors", tab === t.key ? "border-red text-chalk" : "border-transparent text-smoke hover:text-chalk")}
          >
            {t.label}
            {t.key === "messages" && open > 0 ? <span className="rounded-full bg-red px-1.5 text-xs leading-5 text-white" aria-label={`${open} open`}>{open}</span> : null}
          </Link>
        ))}
      </nav>
      {tab === "messages" ? <Messages show={sp.show === "all" ? "all" : "open"} /> : tab === "photos" ? <SitePhotos /> : tab === "testimonials" ? <Testimonials /> : tab === "gallery" ? <Gallery /> : <SettingsTab tab={tab} />}
    </>
  );
}

async function SettingsTab({ tab }: { tab: "text" | "contact" | "fees" }) {
  const s = await getAdminSettings();
  if (tab === "contact") {
    return (
      <Panel>
        <PanelHeader title="Contact & social" description="Shown in the footer, on the Contact page and in receipts." />
        <PanelBody>
          <ContactSettingsForm
            action={saveContactSettings}
            isSample={s.contact_is_sample}
            values={{ phone: s.phone, email: s.email, address: s.address, map_query: s.map_query, opening_hours: s.opening_hours, whatsapp_number: s.whatsapp_number, facebook_url: s.facebook_url, instagram_url: s.instagram_url, youtube_url: s.youtube_url }}
          />
        </PanelBody>
      </Panel>
    );
  }
  if (tab === "fees") {
    return (
      <Panel>
        <PanelHeader title="Fees" description={`The joining fee is now ${formatBDT(s.joining_fee)}. Plan prices are set under Membership Plans.`} />
        <PanelBody><JoiningFeeForm action={saveJoiningFee} values={{ joining_fee: Number(s.joining_fee) }} /></PanelBody>
      </Panel>
    );
  }
  return (
    <Panel>
      <PanelHeader title="Website text" description="The words on the Home and About pages." />
      <PanelBody><GeneralSettingsForm action={saveGeneralSettings} values={{ hero_subtext: s.hero_subtext, about_body: s.about_body, mission: s.mission, vision: s.vision, philosophy: s.philosophy }} /></PanelBody>
    </Panel>
  );
}

async function Testimonials() {
  const rows = await listTestimonialsAdmin();
  return (
    <Panel>
      <PanelHeader title="Testimonials" description="Quotes on the Home page. Samples are marked until you replace them." actions={<TestimonialForm action={saveTestimonial.bind(null, null)} />} />
      {rows.length === 0 ? <EmptyState title="No testimonials yet." /> : (
        <ul className="divide-y divide-iron">
          {rows.map((t) => (
            <li key={t.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
              <div className="min-w-0 max-w-2xl">
                <p className="text-ash">&ldquo;{t.quote}&rdquo;</p>
                <p className="mt-1 text-sm text-smoke">{t.author_name}{t.author_detail ? `, ${t.author_detail}` : ""}</p>
                <div className="mt-2 flex gap-2">
                  {t.is_sample ? <Badge tone="partial">Sample</Badge> : null}
                  {t.is_published ? <Badge tone="info">Shown</Badge> : <Badge tone="muted">Hidden</Badge>}
                </div>
              </div>
              <div className="flex gap-1">
                <TestimonialForm action={saveTestimonial.bind(null, t.id)} values={{ author_name: t.author_name, author_detail: t.author_detail, quote: t.quote, is_published: t.is_published, sort_order: t.sort_order }} />
                <ConfirmButton action={deleteTestimonial.bind(null, t.id)} variant="ghost" label="Delete" title={`Delete ${t.author_name}'s testimonial?`} body="It disappears from the website." confirmLabel="Delete testimonial" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

async function SitePhotos() {
  const rows = new Map((await listSiteMedia()).map((r) => [r.slot, r]));
  const card = (slot: SiteSlot) => {
    const row = rows.get(slot.key);
    const replaced = Boolean(row?.image_url);
    return (
      <SitePhotoCard
        key={slot.key}
        slot={slot}
        current={{ src: row?.image_url ?? slot.fallback.src, alt: replaced ? (row?.alt ?? "") : slot.fallback.alt, replaced }}
        save={saveSitePhoto.bind(null, slot.key)}
        reset={resetSitePhoto.bind(null, slot.key)}
      />
    );
  };
  return (
    <>
      {(["home", "pages"] as const).map((group) => (
        <Panel key={group}>
          <PanelHeader title={group === "home" ? "Home page" : "Other pages"} description="Change any photo on the website. Pick a photo, check the preview, then upload." />
          <PanelBody className="grid gap-6">
            {group === "home" ? (
              <HeroVideoPanel videoUrl={rows.get("hero")?.video_url ?? null} start={startHeroVideoUpload} save={saveHeroVideo} remove={removeHeroVideo} />
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{SITE_SLOTS.filter((s) => s.group === group).map(card)}</div>
          </PanelBody>
        </Panel>
      ))}
    </>
  );
}

async function Gallery() {
  const rows = await listGalleryAdmin();
  return (
    <>
      <Panel>
        <PanelHeader title="Add a photo" />
        <PanelBody><GalleryUploadForm action={uploadGalleryImage} /></PanelBody>
      </Panel>
      <Panel>
        <PanelHeader title="Add a YouTube video" />
        <PanelBody><GalleryVideoForm action={addGalleryVideo} /></PanelBody>
      </Panel>
      {rows.length === 0 ? <Panel><EmptyState title="The gallery is empty." /></Panel> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {rows.map((g) => (
            <Panel key={g.id} className="overflow-hidden">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- bundled defaults, storage uploads and YouTube thumbnails, already sized */}
                <img src={g.image_url} alt={g.caption ?? GALLERY_CATEGORY_LABEL[g.category]} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                {g.youtube_id ? <Badge tone="info" className="absolute left-2 top-2">Video</Badge> : null}
              </div>
              <div className="flex flex-col gap-3 p-4">
                <GalleryItemForm action={updateGalleryImage.bind(null, g.id)} values={{ caption: g.caption, category: g.category, is_published: g.is_published, sort_order: g.sort_order }} />
                <div className="border-t border-iron pt-2 text-right">
                  <ConfirmButton action={deleteGalleryImage.bind(null, g.id)} variant="ghost" label="Delete photo" title="Delete this photo?" body="It is removed from the website gallery." confirmLabel="Delete photo" />
                </div>
              </div>
            </Panel>
          ))}
        </div>
      )}
    </>
  );
}

async function Messages({ show }: { show: "open" | "all" }) {
  return <MessagesInbox messages={await listMessages(show)} show={show} />;
}
