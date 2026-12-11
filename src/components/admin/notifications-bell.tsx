"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useOptimistic, useTransition } from "react";
import { markNotificationsRead } from "@/app/admin/actions";
import type { NotificationItem } from "@/lib/data/notifications";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** The topbar bell: unread count, the latest 20, and "Mark all read". */
export function NotificationsBell({ items, unread }: { items: NotificationItem[]; unread: number }) {
  const [pending, start] = useTransition();
  const [view, markAll] = useOptimistic({ items, unread }, (s) => ({ items: s.items.map((i) => ({ ...i, read: true })), unread: 0 }));
  const unreadIds = view.items.filter((i) => !i.read).map((i) => i.id);

  return (
    <details className="relative">
      <summary className="relative flex size-10 cursor-pointer list-none items-center justify-center rounded-xs text-ash hover:bg-iron hover:text-chalk [&::-webkit-details-marker]:hidden">
        <Bell className="size-5" aria-hidden />
        <span className="sr-only">{view.unread > 0 ? `Notifications, ${view.unread} unread` : "Notifications"}</span>
        {view.unread > 0 ? (
          <span aria-hidden className="absolute right-1 top-1 min-w-4 rounded-full bg-red px-1 text-center text-[11px] font-bold leading-4 text-white">{view.unread > 99 ? "99+" : view.unread}</span>
        ) : null}
      </summary>
      <div className="absolute right-0 top-11 z-40 w-[min(360px,calc(100vw-24px))] rounded-panel border border-iron bg-coal shadow-xl">
        <div className="flex items-center justify-between border-b border-iron px-4 py-3">
          <p className="font-semibold text-chalk">Notifications</p>
          {unreadIds.length > 0 ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => start(async () => { markAll(null); await markNotificationsRead(unreadIds); })}
              className="text-sm text-ash hover:text-chalk disabled:opacity-60"
            >
              Mark all read
            </button>
          ) : null}
        </div>
        {view.items.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-smoke">You&apos;re all caught up.</p>
        ) : (
          <ul className="max-h-96 divide-y divide-iron overflow-y-auto">
            {view.items.map((n) => {
              const body = (
                <>
                  <span className="flex items-start justify-between gap-3">
                    <span className={cn("font-semibold", n.read ? "text-ash" : "text-chalk")}>{n.title}</span>
                    {!n.read ? <span className="mt-1.5 size-2 shrink-0 rounded-full bg-red" aria-label="Unread" /> : null}
                  </span>
                  {n.body ? <span className="mt-0.5 block text-sm text-smoke">{n.body}</span> : null}
                  <span className="mt-1 block text-xs text-smoke">{formatDateTime(n.created_at)}</span>
                </>
              );
              return (
                <li key={n.id}>
                  {n.link?.startsWith("/") ? <Link href={n.link} className="block px-4 py-3 hover:bg-iron/60">{body}</Link> : <div className="px-4 py-3">{body}</div>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </details>
  );
}
