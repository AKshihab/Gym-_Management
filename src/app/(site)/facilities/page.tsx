import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { FacilitiesMosaic } from "@/components/site/sections/facilities-mosaic";
import { getSiteImages } from "@/lib/data/public";

export const metadata: Metadata = {
  title: "Facilities",
  description: "Strength training, weightlifting, cardio, free weights, personal training and lockers at Natural Fitness Gym.",
};

export default async function FacilitiesPage() {
  const media = await getSiteImages();
  return (
    <>
      <PageHeader title="Facilities" intro="Everything you need to train properly, laid out so you are never waiting long for a rack or a pair of dumbbells." image={media.facilities.strength} />
      <FacilitiesMosaic photos={media.facilities} />
    </>
  );
}
