import { STATUS_LABEL, type TicketStatus } from "@/lib/constants";
import { formatDateTime, personName } from "@/lib/format";
import type { CommentRow, EventRow } from "@/lib/types";

type Item =
  | { type: "comment"; at: string; id: string; data: CommentRow }
  | { type: "event"; at: string; id: string; data: EventRow };

function statusLabel(v: string | null) {
  return v ? (STATUS_LABEL[v as TicketStatus] ?? v) : "—";
}

function eventText(e: EventRow): string {
  const actor = personName(e.actor);
  switch (e.kind) {
    case "dibuat":
      return `${actor} membuat tiket`;
    case "status":
      return `${actor} mengubah status dari ${statusLabel(e.from_value)} menjadi ${statusLabel(e.to_value)}`;
    case "penugasan":
      return e.to_value
        ? `${actor} menugaskan tiket kepada ${e.to_value}`
        : `${actor} membatalkan penugasan tiket`;
  }
}

export function Timeline({ comments, events }: { comments: CommentRow[]; events: EventRow[] }) {
  const items: Item[] = [
    ...comments.map((c): Item => ({ type: "comment", at: c.created_at, id: c.id, data: c })),
    ...events.map((e): Item => ({ type: "event", at: e.created_at, id: e.id, data: e })),
  ].sort((a, b) => a.at.localeCompare(b.at));

  return (
    <ol className="space-y-3">
      {items.map((item) =>
        item.type === "event" ? (
          <li key={item.id} className="flex flex-wrap items-baseline gap-x-2 px-1 text-sm text-muted">
            <span>{eventText(item.data)}</span>
            <time dateTime={item.at} className="text-xs">{formatDateTime(item.at)}</time>
          </li>
        ) : (
          <li key={item.id} className="panel p-4">
            <div className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span className="font-medium">{personName(item.data.author)}</span>
              {item.data.author?.role === "admin" && (
                <span className="rounded bg-accent-soft px-1.5 py-0.5 text-xs font-medium text-accent-text">Teknisi</span>
              )}
              <time dateTime={item.at} className="text-xs text-muted">{formatDateTime(item.at)}</time>
            </div>
            <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{item.data.body}</p>
          </li>
        ),
      )}
    </ol>
  );
}
