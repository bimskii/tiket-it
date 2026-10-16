import Link from "next/link";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { formatDateTime, personName } from "@/lib/format";
import type { TicketRow } from "@/lib/types";

export function TicketList({
  tickets,
  showCreator = false,
  showAssignee = false,
  unreadIds = [],
}: {
  tickets: TicketRow[];
  showCreator?: boolean;
  showAssignee?: boolean;
  unreadIds?: string[];
}) {
  const unread = new Set(unreadIds);
  return (
    <div className="panel overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">No. tiket</th>
            <th scope="col" className="px-4 py-3 font-medium">Judul</th>
            <th scope="col" className="px-4 py-3 font-medium">Kategori</th>
            <th scope="col" className="px-4 py-3 font-medium">Prioritas</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            {showCreator && <th scope="col" className="px-4 py-3 font-medium">Pemohon</th>}
            {showAssignee && <th scope="col" className="px-4 py-3 font-medium">Teknisi</th>}
            <th scope="col" className="px-4 py-3 font-medium">Diperbarui</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {tickets.map((t) => (
            <tr key={t.id} className={unread.has(t.id) ? "bg-accent-soft/40 hover:bg-accent-soft/70" : "hover:bg-accent-soft/50"}>
              <td className="px-4 py-3 whitespace-nowrap text-muted">{t.ticket_number}</td>
              <td className="max-w-xs px-4 py-3">
                <Link
                  href={`/tiket/${t.id}`}
                  className={`${unread.has(t.id) ? "font-semibold" : "font-medium"} text-accent-text hover:underline`}
                >
                  {t.title}
                </Link>
                {unread.has(t.id) && (
                  <span className="ml-2 inline-flex rounded-full bg-accent px-2 py-0.5 text-xs font-medium whitespace-nowrap text-on-accent">
                    Balasan baru
                  </span>
                )}
              </td>
              <td className="px-4 py-3">{t.category?.name ?? "—"}</td>
              <td className="px-4 py-3"><PriorityBadge priority={t.priority} /></td>
              <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
              {showCreator && <td className="px-4 py-3">{personName(t.creator)}</td>}
              {showAssignee && (
                <td className="px-4 py-3">{t.assignee ? personName(t.assignee) : <span className="text-muted">Belum ada</span>}</td>
              )}
              <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDateTime(t.updated_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
