import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { ProgramRows } from "@/components/site/sections/programs-list";
import { Wrap } from "@/components/site/sections/section";
import { getPublicPrograms, getSiteImages } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Programs",
  description: "Coach-written training programs for beginners to advanced lifters at Natural Fitness Gym.",
};

export default async function ProgramsPage() {
  const [programs, media] = await Promise.all([getPublicPrograms(), getSiteImages()]);
  return (
    <>
      <PageHeader title="Programs" intro="Simple, proven plans. Your trainer adjusts them to your level once you join." image={media.programsHeader} />
      <section className="py-20 sm:py-28">
        <Wrap>
          {programs.length === 0 ? (
            <p className="text-ash">Coach-written programs will be listed here soon. Ask a trainer for one on your first visit.</p>
          ) : (
            <ProgramRows programs={programs} />
          )}
        </Wrap>
      </section>
    </>
  );
}
