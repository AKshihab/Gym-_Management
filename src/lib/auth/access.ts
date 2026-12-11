import {
  Activity,

  CalendarCheck,
  CreditCard,
  Dumbbell,
  FileText,
  LayoutDashboard,
  Settings,
  ShieldAlert,
  Tags,
  UserCircle,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type AppRole = "admin" | "trainer" | "member";

type NavItem = { href: string; label: string; icon: LucideIcon; roles: AppRole[] };

const STAFF: AppRole[] = ["admin", "trainer"];
const ADMIN: AppRole[] = ["admin"];

/** The admin sidebar, in the order the spec lists it. */
export const ADMIN_NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, roles: STAFF },
  { href: "/admin/members", label: "Members", icon: Users, roles: STAFF },
  { href: "/admin/plans", label: "Membership Plans", icon: Tags, roles: ADMIN },
  { href: "/admin/payments", label: "Payments", icon: CreditCard, roles: ADMIN },
  { href: "/admin/dues", label: "Due Management", icon: ShieldAlert, roles: ADMIN },
  { href: "/admin/attendance", label: "Attendance", icon: CalendarCheck, roles: STAFF },
  { href: "/admin/trainers", label: "Trainers", icon: Activity, roles: STAFF },
  { href: "/admin/workouts", label: "Workout Management", icon: Dumbbell, roles: STAFF },
  { href: "/admin/finance", label: "Income & Expenses", icon: Wallet, roles: ADMIN },
  { href: "/admin/reports", label: "Reports", icon: FileText, roles: ADMIN },
  { href: "/admin/settings", label: "Website Settings", icon: Settings, roles: ADMIN },
  { href: "/admin/profile", label: "Admin Profile", icon: UserCircle, roles: STAFF },
];

/** Admin routes that are not in the sidebar. */
export const EXTRA_ADMIN_ROUTES: Array<{ href: string; roles: AppRole[] }> = [{ href: "/admin/activity", roles: ADMIN }];


const MEMBER: AppRole[] = ["member"];

/** Protected prefixes. A path not under any of these is public. */
const RULES: Array<{ href: string; roles: AppRole[] | "public" }> = [
  ...ADMIN_NAV.map(({ href, roles }) => ({ href, roles })),
  ...EXTRA_ADMIN_ROUTES,
  { href: "/portal", roles: MEMBER },
  { href: "/portal/login", roles: "public" },
  { href: "/receipts", roles: ["admin", "member"] },
];

function under(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(prefix + "/");
}

export function canAccess(role: AppRole | null, pathname: string): boolean {
  const path = pathname.split(/[?#]/)[0] || "/";
  let match: (typeof RULES)[number] | undefined;
  for (const rule of RULES) {
    if (under(path, rule.href) && (!match || rule.href.length > match.href.length)) match = rule;
  }
  if (!match || match.roles === "public") return true;
  return role !== null && match.roles.includes(role);
}

export function homeFor(role: AppRole): "/admin" | "/portal" {
  return role === "member" ? "/portal" : "/admin";
}

/** A post-login target: only same-site paths the role may open. */
export function safeNext(next: string | null | undefined, role: AppRole): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return homeFor(role);
  if (next === "/login" || next.startsWith("/portal/login")) return homeFor(role);
  return canAccess(role, next) ? next : homeFor(role);
}
