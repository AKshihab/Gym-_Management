"use client";

import { useEffect, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { checkIn, checkOut, findMembersForCheckIn } from "@/app/admin/attendance/actions";
import { MembershipBadge } from "@/components/admin/member-badges";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form";
import { Notice, Spinner } from "@/components/ui/states";
import type { CheckInCandidate } from "@/lib/data/admin/attendance";
import { formatDate, formatTime } from "@/lib/format";

type Flash = { tone: "success" | "warn" | "error"; text: string } | null;

/** Front-desk search: type a name, phone or member ID and check them in or out from the result. */
export function CheckInSearch() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<CheckInCandidate[]>([]);
  const [searched, setSearched] = useState("");
  const [flash, setFlash] = useState<Flash>(null);
  const [searching, startSearch] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [, startAction] = useTransition();

  const run = (term: string) => startSearch(async () => {
    setResults(await findMembersForCheckIn(term));
    setSearched(term);
  });

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2 && !/^\d$/.test(term)) return;
    const t = setTimeout(() => run(term), 250);
    return () => clearTimeout(t);
  }, [q]);

  const act = (m: CheckInCandidate) => {
    setBusy(m.id);
    startAction(async () => {
      if (m.inside) {
        const r = await checkOut(m.id);
        setFlash(r.ok ? { tone: "success", text: `${m.full_name}: ${r.message}` } : { tone: "error", text: r.error });
      } else {
        const r = await checkIn(m.id, "manual");
        if (!r.ok) setFlash({ tone: "error", text: r.error });
        else if (r.data?.membershipState === "expired" || r.data?.membershipState === "none")
          setFlash({
            tone: "warn",
            text: `${r.message} ${r.data.membershipState === "expired" && r.data.membershipEnd ? `Membership expired on ${formatDate(r.data.membershipEnd)}.` : "They have no membership."}`,
          });
        else setFlash({ tone: "success", text: r.message ?? "Checked in." });
      }
      setBusy(null);
      if (q.trim()) run(q.trim());
    });
  };

  const shown = q.trim() ? results : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <label htmlFor="checkin-q" className="sr-only">
          Find a member to check in
        </label>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-smoke" aria-hidden />
        <Input id="checkin-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone or member ID" className="h-12 pl-11 text-base" autoComplete="off" autoFocus />
        {searching ? <Spinner className="absolute top-1/2 right-3.5 -translate-y-1/2" /> : null}
      </div>

      <div aria-live="polite">{flash ? <Notice tone={flash.tone}>{flash.text}</Notice> : null}</div>

      {shown.length > 0 ? (
        <ul className="divide-y divide-iron rounded-panel border border-iron">
          {shown.map((m) => {
            const blocked = m.status !== "active";
            return (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold text-chalk">
                    {m.full_name} <span className="font-normal text-smoke">{m.member_code}</span>
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                    <MembershipBadge state={m.membership_state} />
                    {m.membership_state === "expired" && m.membership_end ? <span className="text-red-bright">Membership expired on {formatDate(m.membership_end)}</span> : null}
                    {m.inside && m.checked_in_at ? <span className="text-paid">Inside since {formatTime(m.checked_in_at)}</span> : null}
                    {blocked ? <span className="text-red-bright">Account {m.status}</span> : null}
                  </div>
                </div>
                <Button variant={m.inside ? "outline" : "primary"} onClick={() => act(m)} disabled={busy === m.id || (blocked && !m.inside)}>
                  {busy === m.id ? "Saving…" : m.inside ? "Check out" : "Check in"}
                </Button>
              </li>
            );
          })}
        </ul>
      ) : q.trim().length >= 2 && !searching && searched === q.trim() ? (
        <p className="text-smoke">No member matches &ldquo;{q.trim()}&rdquo;. Try the member ID on their card.</p>
      ) : null}
    </div>
  );
}
