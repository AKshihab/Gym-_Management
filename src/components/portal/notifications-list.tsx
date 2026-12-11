"use client";

import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { markMyNotificationsRead } from "@/app/portal/(member)/actions";
import type { NotificationItem } from "@/lib/data/notifications";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export function NotificationsList({ items }: { items: NotificationItem[] }) {
  const [pending, start] = useTransition();
  const [view, markAll] = useOptimistic(items, (s) => s.map((i) => ({ ...i, read: true })));
  const unread = view.filter((i) => !i.read).length;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="font-semibold text-chalk">Messages from the gym {unread > 0 ? <span className="ml-1 rounded-full bg-red px-1.5 text-xs text-white">{unread}</span> : null}</h2>
        {unread > 0 ? <button type="button" disabled={pending} onClick={() => start(async () => { markAll(null); await markMyNotificationsRead(); })} className="text-sm text-ash hover:text-chalk disabled:opacity-60">Mark all read</button> : null}
      </div>
      {view.length === 0 ? <p className="border-t border-iron px-5 py-6 text-sm text-smoke">Nothing new.</p> : (
        <ul className="divide-y divide-iron border-t border-iron">
          {view.slice(0, 6).map((n) => {
            const inner = (
              <>
                <span className={cn("block font-semibold", n.read ? "text-ash" : "text-chalk")}>{n.title}</span>
                {n.body ? <span className="block text-sm text-smoke">{n.body}</span> : null}
                <span className="mt-0.5 block text-xs text-smoke">{formatDateTime(n.created_at)}</span>
              </>
            );
            return <li key={n.id}>{n.link?.startsWith("/portal") ? <Link href={n.link} className="block px-5 py-3 hover:bg-iron/50">{inner}</Link> : <div className="px-5 py-3">{inner}</div>}</li>;
          })}
        </ul>
      )}
    </div>
  );
}
