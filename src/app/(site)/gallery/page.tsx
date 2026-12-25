import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GalleryGrid } from "@/components/site/gallery-grid";
import { PageHeader } from "@/components/site/page-header";
import { Wrap } from "@/components/site/sections/section";
import { Skeleton } from "@/components/ui/states";
import { getGallery, getSiteImages, type GalleryCategory } from "@/lib/data/public";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos from inside Natural Fitness Gym: the training floor, equipment, coaches and members.",
};

const CATEGORIES: Array<{ value: GalleryCategory | null; label: string }> = [
  { value: null, label: "All" },
  { value: "interior", label: "Interior" },
  { value: "training", label: "Training" },
  { value: "equipment", label: "Equipment" },
  { value: "trainers", label: "Trainers" },
  { value: "members", label: "Members" },
];

export default async function GalleryPage({ searchParams }: PageProps<"/gallery">) {
  const media = await getSiteImages();
  return (
    <>
      <PageHeader title="Gallery" image={media.whyUs} />
      <section className="py-16 sm:py-24">
        <Wrap>
          <Suspense fallback={<Skeleton className="h-[60vh]" />}>
            <FilteredGallery searchParams={searchParams} />
          </Suspense>
        </Wrap>
      </section>
    </>
  );
}

async function FilteredGallery({ searchParams }: { searchParams: PageProps<"/gallery">["searchParams"] }) {
  const { category } = await searchParams;
  const active = CATEGORIES.find((c) => c.value === category)?.value ?? null;
  const photos = await getGallery(active ?? undefined);
  return (
    <>
      <nav aria-label="Gallery categories">
        <ul className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <li key={c.label}>
              <Link
                href={c.value ? `/gallery?category=${c.value}` : "/gallery"}
                aria-current={c.value === active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 items-center rounded-xs border px-4 text-sm font-semibold transition-colors",
                  c.value === active ? "border-chalk bg-chalk text-ink" : "border-steel text-ash hover:border-chalk hover:text-chalk",
                )}
              >
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-8">
        {photos.length === 0 ? (
          <p className="text-ash">No photos in this category yet. Try another one, or see them all.</p>
        ) : (
          <GalleryGrid photos={photos} />
        )}
      </div>
    </>
  );
}
