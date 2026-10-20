import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { RequestList } from "@/components/request-list";
import { createClient } from "@/lib/supabase/server";
import type { RequestRow } from "@/lib/types";
import { dashHref } from "./href";

const FILTERS = [
  { key: "menunggu", label: "Menunggu keputusan" },
  { key: "diterima", label: "Diterima" },
  { key: "selesai", label: "Selesai" },
  { key: "ditolak", label: "Ditolak" },
  { key: "semua", label: "Semua request" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];
const LIMIT = 100;

const HINT: Record<FilterKey, string> = {
  menunggu: "Tidak ada request yang menunggu keputusan.",
  diterima: "Tidak ada request yang sedang dikerjakan.",
  selesai: "Belum ada request yang selesai.",
  ditolak: "Belum ada request yang ditolak.",
  semua: "Belum ada request.",
};

export async function RequestQueue({ rf }: { rf?: string }) {
  const filter: FilterKey = FILTERS.find((x) => x.key === rf)?.key ?? "menunggu";
  const supabase = await createClient();

  let query = supabase
    .from("requests")
    .select(
      "id, request_number, requester_name, division, status, created_at, updated_at, completed_at, admin_note_at, category:request_categories(name)",
    )
    .limit(LIMIT);
  if (filter === "semua") query = query.order("created_at", { ascending: false });
  else {
    query = query.eq("status", filter);
    // Menunggu & diterima: yang terlama dulu. Selesai & ditolak: yang terbaru dulu.
    query = query.order("created_at", { ascending: filter === "menunggu" || filter === "diterima" });
  }

  const { data, error } = await query;
  if (error) throw new Error(`Gagal memuat request: ${error.message}`);
  const requests = (data ?? []) as unknown as RequestRow[];

  return (
    <section className="space-y-4" aria-label="Request karyawan">
      <nav aria-label="Filter request" className="flex flex-wrap gap-2">
        {FILTERS.map((x) => (
          <Link
            key={x.key}
            href={dashHref({ tab: "request", rf: x.key })}
            aria-current={filter === x.key ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${
              filter === x.key ? "border-accent bg-accent font-medium text-on-accent" : "border-line bg-white hover:bg-accent-soft"
            }`}
          >
            {x.label}
          </Link>
        ))}
      </nav>
      {requests.length === 0 ? (
        <EmptyState title="Tidak ada request di sini" hint={HINT[filter]} />
      ) : (
        <>
          <RequestList requests={requests} showRequester />
          {requests.length === LIMIT && <p className="text-sm text-muted">Menampilkan {LIMIT} request teratas.</p>}
        </>
      )}
    </section>
  );
}
