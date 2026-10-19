import Link from "next/link";
import { RequestStatusBadge } from "@/components/badges";
import { formatDateTime } from "@/lib/format";
import type { RequestRow } from "@/lib/types";

export function RequestList({ requests, showRequester = false }: { requests: RequestRow[]; showRequester?: boolean }) {
  return (
    <div className="panel overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">No. request</th>
            {showRequester && <th scope="col" className="px-4 py-3 font-medium">Pemohon</th>}
            <th scope="col" className="px-4 py-3 font-medium">Kategori</th>
            <th scope="col" className="px-4 py-3 font-medium">Status</th>
            <th scope="col" className="px-4 py-3 font-medium">Diajukan</th>
            <th scope="col" className="px-4 py-3 font-medium">Selesai pada</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {requests.map((r) => (
            <tr key={r.id} className="hover:bg-accent-soft/50">
              <td className="px-4 py-3 whitespace-nowrap">
                <Link href={`/request/${r.id}`} className="font-medium text-accent-text hover:underline">
                  {r.request_number}
                </Link>
                {r.admin_note_at && (
                  <span className="ml-2 inline-flex rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium whitespace-nowrap text-accent-text">
                    Ada catatan
                  </span>
                )}
              </td>
              {showRequester && (
                <td className="px-4 py-3">
                  {r.requester_name}
                  <span className="block text-xs text-muted">{r.division}</span>
                </td>
              )}
              <td className="px-4 py-3">{r.category?.name ?? "—"}</td>
              <td className="px-4 py-3"><RequestStatusBadge status={r.status} /></td>
              <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDateTime(r.created_at)}</td>
              <td className="px-4 py-3 whitespace-nowrap text-muted">
                {r.completed_at ? formatDateTime(r.completed_at) : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
