import Link from "next/link";
import { deleteMessage, markMessageHandled } from "@/app/admin/settings/actions";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/states";
import type { MessageRow } from "@/lib/data/admin/settings";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** Messages from the website's contact form. "Handled" moves one out of the open list. */
export function MessagesInbox({ messages, show }: { messages: MessageRow[]; show: "open" | "all" }) {
  const chip = (active: boolean) => cn("inline-flex h-8 items-center rounded-xs border px-3 text-sm font-semibold", active ? "border-chalk bg-chalk text-ink" : "border-steel text-ash hover:text-chalk");
  return (
    <div className="flex flex-col gap-4">
      <nav aria-label="Which messages" className="flex gap-1">
        <Link href="/admin/settings?tab=messages" className={chip(show === "open")} aria-current={show === "open" ? "page" : undefined}>Open</Link>
        <Link href="/admin/settings?tab=messages&show=all" className={chip(show === "all")} aria-current={show === "all" ? "page" : undefined}>All</Link>
      </nav>
      {messages.length === 0 ? (
        <EmptyState title={show === "open" ? "No open messages." : "No messages yet."} body="Messages sent from the website's contact page appear here." />
      ) : (
        <ul className="flex flex-col gap-3">
          {messages.map((m) => (
            <li key={m.id} className="rounded-panel border border-iron bg-coal p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-chalk">{m.name}</p>
                  <p className="text-sm text-ash">
                    {m.phone ? <a href={`tel:${m.phone}`} className="hover:underline">{m.phone}</a> : null}
                    {m.phone && m.email ? <span className="px-2 text-steel">|</span> : null}
                    {m.email ? <a href={`mailto:${m.email}`} className="hover:underline">{m.email}</a> : null}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm text-smoke">
                  {m.handled_at ? <Badge tone="muted">Handled</Badge> : <Badge tone="due">Open</Badge>}
                  <time dateTime={m.created_at}>{formatDateTime(m.created_at)}</time>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-line text-ash">{m.message}</p>
              <div className="mt-3 flex justify-end gap-1">
                {!m.handled_at ? <ConfirmButton action={markMessageHandled.bind(null, m.id)} label="Mark handled" title="Mark this message as handled?" body="It leaves the open list. You can still find it under All." confirmLabel="Mark handled" /> : null}
                <ConfirmButton action={deleteMessage.bind(null, m.id)} variant="ghost" label="Delete" title={`Delete the message from ${m.name}?`} body="This can't be undone." confirmLabel="Delete message" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
