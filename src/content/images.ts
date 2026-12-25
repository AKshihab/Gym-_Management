// Generated from scripts/image-sources.json by scripts/fetch-images.mjs; sizes are the real file sizes.
// Credits: docs/image-credits.md.

export type SiteImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Bundled photos are credited; photos an admin uploads are not. */
  credit?: { name: string; url: string };
  position?: string;
};

export type FacilityKey = "strength" | "weightlifting" | "cardio" | "free-weights" | "personal-training" | "lockers";

function img(src: string, alt: string, width: number, height: number, name: string, pexelsId: number): SiteImage {
  return { src, alt, width, height, credit: { name, url: `https://www.pexels.com/photo/${pexelsId}/` } };
}

const fallback = img("/images/site/fallback.webp", "Weight plate standing on a quiet gym floor", 1200, 900, "Tima Miroshnichenko", 6389891);

export const images = {
  hero: {
    src: "/images/site/hero-dumbbells.webp",
    alt: "Rows of dumbbells on racks beside a member training in a bright gym",
    width: 2400,
    height: 1350,
    credit: { name: "Danielle Cerullo", url: "https://unsplash.com/photos/CQfNt66ttZM" },
    position: "50% 43%",
  },
  about: [img("/images/site/about-room.webp", "Open training room with rings, ropes and plyo boxes in soft window light", 1600, 1067, "Tima Miroshnichenko", 6390225), img("/images/site/about-coaching.webp", "Coach and member reviewing a training plan on a clipboard", 1600, 900, "Vitaly Gariev", 39219680)] as [SiteImage, SiteImage],
  whyUs: img("/images/site/why-us.webp", "Dumbbell racks and medicine balls along a brick wall in a dim gym", 1200, 1600, "Tima Miroshnichenko", 6389892),
  facilities: {
    "strength": img("/images/facilities/strength.webp", "Lifter gripping a barbell inside a power rack", 1600, 1200, "Tima Miroshnichenko", 5327539),
    "weightlifting": img("/images/facilities/weightlifting.webp", "Lifter setting up a deadlift with a loaded barbell", 1600, 1200, "Victor Freitas", 841130),
    "cardio": img("/images/facilities/cardio.webp", "Row of treadmills and bikes along a bright gym floor", 1600, 1200, "Mario García", 12250460),
    "free-weights": img("/images/facilities/free-weights.webp", "Rack of black and red dumbbells in a training room", 1600, 1200, "Andrea Piacquadio", 3916766),
    "personal-training": img("/images/facilities/personal-training.webp", "Coach correcting a member's push-up form on the gym floor", 1600, 1200, "Vitaly Gariev", 39219699),
    "lockers": img("/images/facilities/lockers.webp", "Numbered metal lockers under a warm wooden wall", 1600, 1200, "Polina Tankilevitch", 3875521),
  } satisfies Record<FacilityKey, SiteImage>,
  plans: img("/images/site/plans.webp", "Barbells standing upright in a rack in a dark gym", 1200, 1600, "Tima Miroshnichenko", 6389856),
  trainersBand: img("/images/site/trainers-band.webp", "Lifter loading a weight plate in a dark strength area", 1600, 1067, "Tima Miroshnichenko", 5327551),
  programs: [
    img("/images/programs/rows.webp", "Athlete doing single-arm dumbbell rows on a bench", 1200, 900, "Tima Miroshnichenko", 5327487),
    img("/images/programs/pull-ups.webp", "Athlete doing chin-ups on a pull-up frame", 1200, 900, "Andrea Piacquadio", 3838290),
    img("/images/programs/conditioning.webp", "Athlete skipping rope in a conditioning room", 1200, 900, "Tima Miroshnichenko", 5750636),
  ] as SiteImage[],
  testimonials: img("/images/site/testimonials.webp", "Black and white barbell on a gym floor in soft fog", 1600, 1067, "Tima Miroshnichenko", 6389074),
  contact: img("/images/site/contact.webp", "Heavy bag hanging under a single lamp in a dark gym", 1200, 1600, "Mathias Reding", 9669473),
  login: img("/images/site/login.webp", "Athlete sitting on a locker room bench before training", 1600, 1067, "Tima Miroshnichenko", 6389861),
  og: img("/images/site/og.jpg", "Loaded barbell resting on a misty gym floor beside tall windows", 1200, 630, "Tima Miroshnichenko", 6389516),
  fallback,
};

/** Photos the seed data points at (trainers, exercises, gallery), with their credits. */
export const dataImages: SiteImage[] = [
  img("/images/trainers/sajid.webp", "Trainer standing in front of medicine ball shelves", 900, 1200, "Tima Miroshnichenko", 6388528),
  img("/images/trainers/tahmina.webp", "Trainer pressing dumbbells on a shoulder press machine", 900, 1200, "Andrea Piacquadio", 3775576),
  img("/images/trainers/rezaul.webp", "Trainer curling a dumbbell beside a plate-loaded rack", 900, 1200, "Andrea Piacquadio", 3917386),
  img("/images/trainers/imtiaz.webp", "Trainer chalking his hands before a set", 900, 1200, "Ketut Subiyanto", 4720534),
  img("/images/exercises/chest.webp", "Barbell bench press in a modern gym", 800, 600, "Andrea Piacquadio", 3837743),
  img("/images/exercises/back.webp", "Lat pulldown seen from behind", 800, 600, "foad shariyati", 30165244),
  img("/images/exercises/shoulder.webp", "Seated shoulder press machine", 800, 600, "Andrea Piacquadio", 3837388),
  img("/images/exercises/biceps.webp", "Seated dumbbell work on a bench", 800, 600, "Tima Miroshnichenko", 5327508),
  img("/images/exercises/triceps.webp", "Cable triceps exercise at a pulley station", 800, 600, "Tuti Isnawati", 40309339),
  img("/images/exercises/legs.webp", "Barbell back squat in a power rack", 800, 600, "Tima Miroshnichenko", 5327530),
  img("/images/exercises/abs.webp", "Two athletes holding planks on red mats", 800, 600, "Pavel Danilyuk", 6339462),
  img("/images/exercises/cardio.webp", "Row of cardio machines in a bright gym", 800, 600, "Adrinil Dennis", 39142316),
  img("/images/gallery/g01.webp", "Athlete catching his breath between sets", 1200, 800, "Tima Miroshnichenko", 6388393),
  img("/images/gallery/g02.webp", "Athlete pressing a barbell on a flat bench", 1200, 800, "Tima Miroshnichenko", 5327556),
  img("/images/gallery/g03.webp", "Athlete working a cable machine", 1200, 800, "Tima Miroshnichenko", 5327500),
  img("/images/gallery/g04.webp", "Dumbbells set down beside an athlete's feet", 1200, 800, "Tima Miroshnichenko", 5327447),
  img("/images/gallery/g05.webp", "Hands gripping a barbell for a deadlift", 1200, 800, "Tima Miroshnichenko", 5327527),
  img("/images/gallery/g06.webp", "Stacked dumbbells in front of a full rack", 1200, 1800, "Ivan S", 4164760),
  img("/images/gallery/g07.webp", "Long dumbbell rack reflected in a mirror", 1200, 1800, "Ivan S", 4164765),
  img("/images/gallery/g08.webp", "Close view of dumbbells on a dark rack", 1200, 1800, "Nica's Photo", 14289784),
  img("/images/gallery/g09.webp", "Athlete working a heavy bag in boxing gloves", 1200, 800, "Tima Miroshnichenko", 5750760),
  img("/images/gallery/g10.webp", "Chalked hands and wrist wraps before a lift", 1200, 800, "Alexa Popovich", 14762138),
  img("/images/gallery/g11.webp", "Two members on lat pulldown machines", 1200, 800, "Tuti Isnawati", 40309381),
  img("/images/gallery/g12.webp", "Barbell loaded with bumper plates at the start of a lift", 1200, 800, "Victor Freitas", 949134),
];

export function allImages(): SiteImage[] {
  const { about, facilities, programs, ...single } = images;
  return [...Object.values(single), ...about, ...Object.values(facilities), ...programs, ...dataImages];
}
