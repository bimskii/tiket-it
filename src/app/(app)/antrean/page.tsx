import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
import { TicketList } from "@/components/ticket-list";
import { requireAdmin } from "@/lib/auth";
import { getUnread } from "@/lib/unread";
import { ACTIVE_STATUSES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { TicketRow } from "@/lib/types";

export const metadata: Metadata = { title: "Antrean" };

const FILTERS = [
  { key: "aktif", label: "Aktif" },
  { key: "belum", label: "Belum ditugaskan" },
  { key: "saya", label: "Ditugaskan ke saya" },
  { key: "selesai", label: "Selesai dan ditutup" },
  { key: "semua", label: "Semua tiket" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];
const LIMIT = 100;

// Kolom yang dapat diurutkan. Nomor tiket berformat TKT-000123 (diberi nol di depan), jadi urutan teks = urutan angka.
const SORTS = { no: "ticket_number", diperbarui: "updated_at" } as const;
type SortKey = keyof typeof SORTS;
type Dir = "asc" | "desc";

function queueHref(f: FilterKey, urut: SortKey | null, arah: Dir) {
  const sp = new URLSearchParams();
  if (f !== "aktif") sp.set("f", f);
  if (urut) {
    sp.set("urut", urut);
    sp.set("arah", arah);
  }
  const qs = sp.toString();
  return qs ? `/antrean?${qs}` : "/antrean";
}

export default async function QueuePage({ searchParams }: { searchParams: Promise<{ f?: string; urut?: string; arah?: string }> }) {
  const admin = await requireAdmin();
  const { f, urut, arah } = await searchParams;
  const filter: FilterKey = FILTERS.some((x) => x.key === f) ? (f as FilterKey) : "aktif";
  const sortKey: SortKey | null = urut && Object.hasOwn(SORTS, urut) ? (urut as SortKey) : null;
  const dir: Dir = arah === "asc" ? "asc" : "desc";

  const supabase = await createClient();
  const unread = await getUnread();
  let query = supabase
    .from("tickets")
    .select(
      "id, ticket_number, title, status, priority, created_at, updated_at, category:categories(name), creator:profiles!tickets_created_by_fkey(full_name, email), assignee:profiles!tickets_assigned_to_fkey(full_name, email)",
    )
    .limit(LIMIT);

  if (filter === "selesai") {
    query = query.in("status", ["selesai", "ditutup"]);
  } else if (filter !== "semua") {
    query = query.in("status", ACTIVE_STATUSES);
    if (filter === "belum") query = query.is("assigned_to", null);
    if (filter === "saya") query = query.eq("assigned_to", admin.id);
  }

  if (sortKey) {
    // Urutan pilihan admin; nomor tiket menjadi pembeda jika waktu pembaruan sama.
    query = query.order(SORTS[sortKey], { ascending: dir === "asc" });
    if (sortKey === "diperbarui") query = query.order("ticket_number", { ascending: dir === "asc" });
  } else if (filter === "semua" || filter === "selesai") {
    query = query.order("updated_at", { ascending: false });
  } else {
    // Bawaan antrean aktif: prioritas tertinggi dulu (urutan enum), lalu yang terlama.
    query = query.order("priority", { ascending: false }).order("created_at", { ascending: true });
  }

  const { data, error } = await query;
  if (error) throw new Error(`Gagal memuat antrean: ${error.message}`);
  const tickets = (data ?? []) as unknown as TicketRow[];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Antrean tiket</h1>
        <RefreshButton />
      </div>
      <nav aria-label="Filter antrean" className="flex flex-wrap gap-2">
        {FILTERS.map((x) => (
          <Link
            key={x.key}
            href={queueHref(x.key, sortKey, dir)}
            aria-current={filter === x.key ? "page" : undefined}
            className={`rounded-full border px-3 py-1 text-sm ${
              filter === x.key ? "border-accent bg-accent font-medium text-on-accent" : "border-line bg-white hover:bg-accent-soft"
            }`}
          >
            {x.label}
          </Link>
        ))}
        {sortKey && (
          <Link href={queueHref(filter, null, dir)} className="px-2 py-1 text-sm text-accent-text hover:underline">
            Kembali ke urutan bawaan
          </Link>
        )}
      </nav>
      {tickets.length === 0 ? (
        <EmptyState
          title="Tidak ada tiket di sini"
          hint={filter === "belum" ? "Semua tiket aktif sudah punya penanggung jawab." : "Belum ada tiket yang cocok dengan filter ini."}
        />
      ) : (
        <>
          <TicketList
            tickets={tickets}
            showCreator
            showAssignee
            unreadIds={unread.ids}
            sortHeaders={{
              no: {
                dir: sortKey === "no" ? dir : null,
                href: queueHref(filter, "no", sortKey === "no" && dir === "asc" ? "desc" : "asc"),
              },
              diperbarui: {
                dir: sortKey === "diperbarui" ? dir : null,
                href: queueHref(filter, "diperbarui", sortKey === "diperbarui" && dir === "desc" ? "asc" : "desc"),
              },
            }}
          />
          {tickets.length === LIMIT && <p className="text-sm text-muted">Menampilkan {LIMIT} tiket teratas.</p>}
        </>
      )}
    </div>
  );
}
