import { z } from "zod";
import { youtubeId } from "@/lib/youtube";

/* ---------- helpers ---------- */

/** Bangladeshi mobile numbers in their local 11-digit form: 01XXXXXXXXX. */
export function normalizePhone(input: string): string {
  const digits = input.replace(/[^\d]/g, "");
  if (digits.startsWith("880")) return digits.slice(2);
  if (digits.startsWith("88") && digits.length === 13) return digits.slice(2);
  return digits;
}

const PHONE_MESSAGE = "Use an 11-digit mobile number, like 01711223344.";
const BD_MOBILE = /^01[3-9]\d{8}$/;

const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

const phone = z
  .string({ error: PHONE_MESSAGE })
  .transform(normalizePhone)
  .refine((v) => BD_MOBILE.test(v), { error: PHONE_MESSAGE });

const optionalPhone = z.preprocess(emptyToNull, phone.nullable().default(null));

const optionalText = (max: number) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, { error: `Keep this under ${max} characters.` }).nullable().default(null));

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Pick a date." });
const optionalDate = z.preprocess(emptyToNull, isoDate.nullable().default(null));

const money = (label: string) =>
  z.coerce
    .number({ error: `Enter the ${label} in taka.` })
    .finite({ error: `Enter the ${label} in taka.` })
    .min(0, { error: `The ${label} can't be negative.` })
    .max(10_000_000, { error: `That ${label} looks too large.` })
    .transform((v) => Math.round(v * 100) / 100);

const positiveMoney = (label: string) =>
  money(label).refine((v) => v > 0, { error: `Enter an amount above zero.` });

const checkbox = z.preprocess((v) => v === true || v === "on" || v === "true" || v === "1", z.boolean());

const lines = z.preprocess(
  (v) =>
    typeof v === "string"
      ? v
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean)
      : v,
  z.array(z.string().max(120)).max(12, { error: "Keep it to 12 lines or fewer." }),
);

/** First error message per field, for showing next to inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/* ---------- enums shared with the database ---------- */

export const GENDERS = ["male", "female", "other"] as const;
export const MEMBER_STATUSES = ["active", "inactive", "suspended"] as const;
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
export const PAYMENT_METHODS = ["cash", "bkash", "nagad", "bank_transfer"] as const;
export const PLAN_DURATIONS = [1, 3, 6, 12] as const;
export const EXPENSE_CATEGORIES = ["equipment", "electricity", "rent", "staff_salary", "maintenance", "other"] as const;
/** Other income only. Membership and joining fees arrive as payments and are never typed in here. */
export const INCOME_CATEGORIES = ["personal_training", "supplements", "locker_rent", "day_pass", "other"] as const;
export const TRAINER_STATUSES = ["active", "on_leave", "inactive"] as const;
export const EXERCISE_CATEGORIES = ["chest", "back", "shoulder", "biceps", "triceps", "legs", "abs", "cardio"] as const;
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;

export const PAYMENT_METHOD_LABEL: Record<(typeof PAYMENT_METHODS)[number], string> = {
  cash: "Cash",
  bkash: "bKash",
  nagad: "Nagad",
  bank_transfer: "Bank transfer",
};

export const EXPENSE_CATEGORY_LABEL: Record<(typeof EXPENSE_CATEGORIES)[number], string> = {
  equipment: "Equipment",
  electricity: "Electricity",
  rent: "Rent",
  staff_salary: "Staff salary",
  maintenance: "Maintenance",
  other: "Other",
};

export const INCOME_CATEGORY_LABEL: Record<(typeof INCOME_CATEGORIES)[number], string> = {
  personal_training: "Personal training",
  supplements: "Supplements",
  locker_rent: "Locker rent",
  day_pass: "Day pass",
  other: "Other",
};

export const EXERCISE_CATEGORY_LABEL: Record<(typeof EXERCISE_CATEGORIES)[number], string> = {
  chest: "Chest",
  back: "Back",
  shoulder: "Shoulder",
  biceps: "Biceps",
  triceps: "Triceps",
  legs: "Legs",
  abs: "Abs",
  cardio: "Cardio",
};

/* ---------- schemas ---------- */

export const memberSchema = z.object({
  full_name: z.string().trim().min(1, { error: "Enter the member's full name." }).max(120),
  phone,
  email: z.preprocess(emptyToNull, z.email({ error: "Enter a valid email address." }).nullable().default(null)),
  gender: z.enum(GENDERS, { error: "Choose a gender." }),
  age: z.preprocess(
    emptyToNull,
    z.coerce.number().int({ error: "Age must be a whole number." }).min(10, { error: "Age must be at least 10." }).max(100, { error: "Age must be 100 or less." }).nullable().default(null),
  ),
  blood_group: z.preprocess(emptyToNull, z.enum(BLOOD_GROUPS, { error: "Choose a blood group." }).nullable().default(null)),
  address: optionalText(300),
  joining_date: isoDate,
  monthly_fee: money("monthly fee"),
  emergency_contact_name: optionalText(120),
  emergency_contact_phone: optionalPhone,
  status: z.enum(MEMBER_STATUSES, { error: "Choose an account status." }),
  notes: optionalText(1000),
});
export type MemberInput = z.infer<typeof memberSchema>;

/** A member's portal login: the same rule for the Add member form and the Create login dialog. */
export const memberLoginSchema = z.object({
  email: z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.email({ error: "Enter a valid email address." })).transform((v) => v.toLowerCase()),
  password: z.string().min(8, { error: "Use at least 8 characters." }).max(72, { error: "Keep it under 72 characters." }),
});

type NewMemberLogin = { ok: true; login: { email: string; password: string } | null } | { ok: false; fieldErrors: Record<string, string> };

/** Add member: a filled password means "create a portal login"; an empty one means no login. */
export function parseNewMemberLogin(input: { email: string | null; password: string | null }): NewMemberLogin {
  if (!input.password) return { ok: true, login: null };
  if (!input.email?.trim()) return { ok: false, fieldErrors: { email: "Add an email to create a login." } };
  const parsed = memberLoginSchema.safeParse(input);
  return parsed.success ? { ok: true, login: parsed.data } : { ok: false, fieldErrors: fieldErrors(parsed.error) };
}

/** The few fields members may change themselves in the portal. */
export const memberSelfUpdateSchema = z.object({
  phone,
  address: optionalText(300),
  emergency_contact_name: optionalText(120),
  emergency_contact_phone: optionalPhone,
});

export const planSchema = z.object({
  name: z.string().trim().min(1, { error: "Name the plan." }).max(60),
  duration_months: z.coerce
    .number()
    .refine((v) => (PLAN_DURATIONS as readonly number[]).includes(v), { error: "Choose 1, 3, 6 or 12 months." }),
  price: money("price"),
  benefits: lines,
  description: optionalText(300),
  is_featured: checkbox.default(false),
  is_active: checkbox.default(true),
  price_confirmed: checkbox.default(false),
  sort_order: z.coerce.number().int().min(0).max(100).default(0),
});

export const assignMembershipSchema = z.object({
  member_id: z.uuid(),
  plan_id: z.uuid({ error: "Choose a plan." }),
  start_date: isoDate,
  price: money("price"),
  charge_joining_fee: checkbox.default(false),
});

export const paymentSchema = z.object({
  charge_id: z.uuid({ error: "Choose what this payment is for." }),
  amount: positiveMoney("amount"),
  method: z.enum(PAYMENT_METHODS, { error: "Choose how they paid." }),
  paid_on: isoDate,
  reference: optionalText(80),
  note: optionalText(300),
});

export const voidPaymentSchema = z.object({
  payment_id: z.uuid(),
  reason: z.string().trim().min(5, { error: "Say why this payment is being voided." }).max(300),
});

export const expenseSchema = z.object({
  amount: positiveMoney("amount"),
  category: z.enum(EXPENSE_CATEGORIES, { error: "Choose a category." }),
  spent_on: isoDate,
  description: optionalText(300),
});

export const incomeSchema = z.object({
  amount: positiveMoney("amount"),
  category: z.enum(INCOME_CATEGORIES, { error: "Choose a category." }),
  received_on: isoDate,
  description: optionalText(300),
});

export const trainerSchema = z.object({
  full_name: z.string().trim().min(1, { error: "Enter the trainer's name." }).max(120),
  specialization: z.string().trim().min(1, { error: "Say what they coach." }).max(120),
  experience_years: z.coerce.number().int().min(0).max(60),
  phone: optionalPhone,
  email: z.preprocess(emptyToNull, z.email({ error: "Enter a valid email address." }).nullable().default(null)),
  bio: optionalText(600),
  status: z.enum(TRAINER_STATUSES),
  show_on_website: checkbox.default(true),
  sort_order: z.coerce.number().int().min(0).max(100).default(0),
});

export const exerciseSchema = z.object({
  name: z.string().trim().min(1, { error: "Name the exercise." }).max(80),
  category: z.enum(EXERCISE_CATEGORIES, { error: "Choose a muscle group." }),
  instructions: optionalText(1200),
  default_sets: z.coerce.number().int().min(1).max(20).default(3),
  default_reps: z.string().trim().min(1).max(20).default("10"),
});

export const workoutPlanSchema = z.object({
  name: z.string().trim().min(1, { error: "Name the plan." }).max(80),
  goal: optionalText(200),
  level: z.enum(["beginner", "intermediate", "advanced"]),
  description: optionalText(600),
});

export const workoutItemSchema = z.object({
  plan_id: z.uuid(),
  exercise_id: z.uuid({ error: "Choose an exercise." }),
  day_of_week: z.coerce.number().int().min(1).max(7),
  sets: z.coerce.number().int().min(1).max(20),
  reps: z.string().trim().min(1, { error: "Enter reps, like 8-12." }).max(20),
  rest_seconds: z.preprocess(emptyToNull, z.coerce.number().int().min(0).max(600).nullable().default(null)),
  notes: optionalText(200),
});

export const contactSchema = z
  .object({
    name: z.string().trim().min(1, { error: "Tell us your name." }).max(120),
    phone: z.preprocess(emptyToNull, phone.nullable().default(null)),
    email: z.preprocess(emptyToNull, z.email({ error: "Enter a valid email address." }).nullable().default(null)),
    message: z.string().trim().min(5, { error: "Write a short message." }).max(2000),
  })
  .superRefine((v, ctx) => {
    if (!v.phone && !v.email) {
      ctx.addIssue({ code: "custom", path: ["phone"], message: "Leave a phone number or an email so we can reply." });
    }
  });

export const optionalDateSchema = optionalDate;

/* ---------- website settings, profile ---------- */

const requiredText = (max: number, message: string) => z.string({ error: message }).trim().min(1, { error: message }).max(max, { error: `Keep this under ${max} characters.` });
const longText = (max: number) => z.preprocess((v) => (v == null ? "" : v), z.string().trim().max(max, { error: `Keep this under ${max} characters.` }));
const httpsUrl = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .max(300)
    .refine((v) => /^https:\/\/[^\s/$.?#].[^\s]*$/i.test(v), { error: "Use a full web address that starts with https://" })
    .nullable()
    .default(null),
);

export const generalSettingsSchema = z.object({
  hero_subtext: longText(300),
  about_body: longText(3000),
  mission: longText(600),
  vision: longText(600),
  philosophy: longText(600),
});

export const contactSettingsSchema = z.object({
  phone: requiredText(40, "Enter the gym's phone number."),
  email: z.preprocess((v) => (typeof v === "string" ? v.trim() : ""), z.union([z.literal(""), z.email({ error: "Enter a valid email address." })])),
  address: requiredText(300, "Enter the gym's address."),
  map_query: longText(200),
  opening_hours: longText(300),
  facebook_url: httpsUrl,
  instagram_url: httpsUrl,
  youtube_url: httpsUrl,
  whatsapp_number: optionalPhone,
});

export const joiningFeeSchema = z.object({ joining_fee: money("joining fee") });

export const testimonialSchema = z.object({
  author_name: requiredText(80, "Enter who said it."),
  author_detail: optionalText(80),
  quote: z.string().trim().min(5, { error: "Write at least a short sentence." }).max(500, { error: "Keep it under 500 characters." }),
  is_published: checkbox,
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const GALLERY_CATEGORIES = ["interior", "training", "equipment", "trainers", "members"] as const;
export const GALLERY_CATEGORY_LABEL: Record<(typeof GALLERY_CATEGORIES)[number], string> = {
  interior: "Interior",
  training: "Training",
  equipment: "Equipment",
  trainers: "Trainers",
  members: "Members",
};

/** The description an admin may give a replaced website photo; empty means none. */
export const sitePhotoSchema = z.object({ alt: optionalText(160) });

export const galleryImageSchema = z.object({
  caption: optionalText(120),
  category: z.enum(GALLERY_CATEGORIES, { error: "Choose a category." }),
  is_published: checkbox,
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

/** A gallery video: the gallery fields plus a YouTube link. */
export const galleryVideoSchema = galleryImageSchema.extend({
  youtube_url: z.preprocess(
    (v) => (typeof v === "string" ? v : ""),
    z.string().refine((v) => youtubeId(v) !== null, { error: "Paste a YouTube link, like https://youtu.be/abc123XYZ_0" }),
  ),
});

export const profileSchema = z.object({
  full_name: requiredText(120, "Enter your name."),
  phone: optionalPhone,
});

export const passwordChangeSchema = z
  .object({
    current_password: z.string().min(1, { error: "Enter your current password." }),
    new_password: z.string().min(8, { error: "Use at least 8 characters." }).max(72, { error: "Keep it under 72 characters." }),
    confirm_password: z.string(),
  })
  .superRefine((v, ctx) => {
    if (v.new_password !== v.confirm_password) ctx.addIssue({ code: "custom", path: ["confirm_password"], message: "The new passwords don't match." });
  });

/** One progress entry: an exercise with what was lifted, or a general note. */
export const progressLogSchema = z.object({
  member_id: z.uuid({ error: "Choose a member." }),
  exercise_id: z.preprocess((v) => (v === "" ? null : v), z.uuid().nullable()),
  logged_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { error: "Pick a date." }),
  sets: z.preprocess((v) => (v === "" || v === null ? null : v), z.coerce.number().int().min(1).max(50).nullable()),
  reps: z.preprocess((v) => (typeof v === "string" ? v.trim() || null : null), z.string().max(20).nullable()),
  weight_kg: z.preprocess((v) => (v === "" || v === null ? null : v), z.coerce.number({ error: "Enter the weight in kg." }).min(0).max(1000).nullable()),
  notes: z.preprocess((v) => (typeof v === "string" ? v.trim() || null : null), z.string().max(300).nullable()),
});
