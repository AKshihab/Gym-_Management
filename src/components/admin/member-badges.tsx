import { Badge, type Tone } from "@/components/ui/badge";
import { MEMBERSHIP_STATE_LABEL, type MembershipState } from "@/lib/domain/membership";

const STATE_TONE: Record<MembershipState, Tone> = { active: "paid", expiring: "partial", expired: "due", none: "muted" };

export function MembershipBadge({ state }: { state: string | null }) {
  const s = (state ?? "none") as MembershipState;
  return <Badge tone={STATE_TONE[s] ?? "muted"}>{MEMBERSHIP_STATE_LABEL[s] ?? "No membership"}</Badge>;
}

const STATUS_LABEL: Record<string, string> = { active: "Active", inactive: "Inactive", suspended: "Suspended" };

export function AccountStatusBadge({ status, archived }: { status: string | null; archived?: boolean }) {
  if (archived) return <Badge tone="muted">Archived</Badge>;
  return <Badge tone={status === "active" ? "neutral" : status === "suspended" ? "due" : "muted"}>{STATUS_LABEL[status ?? ""] ?? "Unknown"}</Badge>;
}

const CHARGE_TONE: Record<string, Tone> = { paid: "paid", partial: "partial", due: "due" };
const CHARGE_LABEL: Record<string, string> = { paid: "Paid", partial: "Partly paid", due: "Due" };

export function ChargeBadge({ status }: { status: string | null }) {
  return <Badge tone={CHARGE_TONE[status ?? ""] ?? "muted"}>{CHARGE_LABEL[status ?? ""] ?? "Unknown"}</Badge>;
}

/** A square thumbnail, or the member's initials when there is no photo. */
export function MemberAvatar({ name, url, size = 36 }: { name: string; url?: string | null; size?: number }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URLs; the image optimiser would cache them past expiry
    <img src={url} alt="" width={size} height={size} className="shrink-0 bg-iron object-cover" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden className="grid shrink-0 place-items-center bg-iron text-xs font-semibold text-ash" style={{ width: size, height: size }}>
      {initials || "?"}
    </span>
  );
}

const TRAINER_STATUS: Record<string, { label: string; tone: Tone }> = {
  active: { label: "Active", tone: "paid" },
  on_leave: { label: "On leave", tone: "partial" },
  inactive: { label: "Inactive", tone: "muted" },
};

export function TrainerStatusBadge({ status }: { status: string }) {
  const s = TRAINER_STATUS[status] ?? { label: status, tone: "muted" as Tone };
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
