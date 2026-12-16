import type { FacilityKey } from "./images";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/facilities", label: "Facilities" },
  { href: "/membership", label: "Membership" },
  { href: "/trainers", label: "Trainers" },
  { href: "/programs", label: "Programs" },
  { href: "/gallery", label: "Gallery" },
  { href: "/contact", label: "Contact" },
] as const;

/** The links in the desktop header bar. The mobile menu and the footer carry all of NAV. */
const BAR: readonly string[] = ["/about", "/facilities", "/membership", "/trainers", "/contact"];
export const HEADER_NAV = NAV.filter((item) => BAR.includes(item.href));

export const FACILITIES: Array<{ key: FacilityKey; title: string; body: string }> = [
  {
    key: "strength",
    title: "Strength Training",
    body: "Power racks, platforms and benches set up for squats, presses and pulls, with room to load and unload safely.",
  },
  {
    key: "weightlifting",
    title: "Weightlifting",
    body: "Calibrated bars and bumper plates for deadlifts and Olympic lifts, on rubber flooring that takes a drop.",
  },
  {
    key: "cardio",
    title: "Cardio Zone",
    body: "Treadmills, bikes and rowers for warm-ups, conditioning days and steady fat-loss work.",
  },
  {
    key: "free-weights",
    title: "Free Weights",
    body: "A full dumbbell run from light to heavy, kettlebells and plates, so nobody waits for a pair.",
  },
  {
    key: "personal-training",
    title: "Personal Training",
    body: "One-to-one coaching that starts with how you move today and builds a plan you can keep.",
  },
  {
    key: "lockers",
    title: "Locker Facilities",
    body: "Lockable storage, changing space and a place to sit before you leave.",
  },
];

export const WHY_US: Array<{ title: string; body: string }> = [
  {
    title: "Drug-free, start to finish",
    body: "We coach natural training only. No steroids, no shortcuts, and no pressure to buy anything to keep up.",
  },
  {
    title: "Coaches who check your form",
    body: "Trainers walk the floor and correct technique, so you add weight without adding injuries.",
  },
  {
    title: "Plans written for your week",
    body: "Your program fits the days you can actually train, and changes when your goals do.",
  },
  {
    title: "Progress you can see",
    body: "Attendance, payments and your workout plan sit in your member portal, so you always know where you stand.",
  },
];
