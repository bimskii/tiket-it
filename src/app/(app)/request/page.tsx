import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
import { RequestList } from "@/components/request-list";
import { requireUser } from "@/lib/auth";
import { personName } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Profile, RequestRow } from "@/lib/types";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Request" };

const SELECT =
  "id, request_number, requester_name, division, status, created_at, updated_at, completed_at, admin_note_at, category:request_categories(name)";
const LIMIT = 100;

const FILTERS = [
  { key: "belum", label: "Belum selesai" },
  { key: "selesai", label: "Selesai" },
  { key: "semua", label: "Semua request" },
] as const;
type FilterKey = (typeof FILTERS)[number]["key"];

export default async function RequestPage({ searchParams }: { searchParams: Promise<{ f?: string }> }) {
  const user = await requireUser();
  const { f } = await searchParams;
  const filter: FilterKey = FILTERS.some((x) => x.key === f) ? (f as FilterKey) : "belum";
  return user.role === "admin" ? <AdminRequests filter={filter} /> : <EmployeeRequests user={user} />;
}

async function EmployeeRequests({ user }: { user: Profile }) {
  const supabase = await createClient();
  const [catRes, reqRes] = await Promise.all([
    supabase.from("request_categories").select("id, name").eq("is_active", true).order("name"),
    supabase.from("requests").select(SELECT).eq("created_by", user.id).order("created_at", { ascending: false }).limit(LIMIT),
  ]);
  if (catRes.error) throw new Error(`Gagal memuat kategori request: ${catRes.error.message}`);
  if (reqRes.error) throw new Error(`Gagal memuat request: ${reqRes.error.message}`);
  const categories = catRes.data ?? [];
  const requests = (reqRes.data ?? []) as unknown as RequestRow[];

  return (
    <div className="space-y-8">
      <section className="mx-auto max-w-2xl space-y-4">
        <div>
          <h1 className="text-xl font-semibold">Request perangkat</h1>
          <p className="mt-1 text-sm text-muted">
            Ajukan penggantian hardware atau peripheral, atau permintaan maintenance perangkat. Untuk kendala yang perlu ditangani segera, gunakan menu Tiket saya.
          </p>
        </div>
        {categories.length > 0 ? (
          <RequestForm categories={categories} userId={user.id} defaultName={personName(user)} />
        ) : (
          <EmptyState
            title="Belum ada kategori request"
            hint="Request belum dapat dikirim karena admin belum menyiapkan kategori. Hubungi tim IT."
          />
        )}
      </section>

      <section className="space-y-3" aria-labelledby="mine-h">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mine-h" className="text-lg font-semibold">Request saya</h2>
          <RefreshButton />
        </div>
        {requests.length === 0 ? (
          <EmptyState title="Anda belum mengirim request" hint="Request yang Anda kirim akan muncul di sini beserta statusnya." />
        ) : (
          <>
            <RequestList requests={requests} />
            {requests.length === LIMIT && <p className="text-sm text-muted">Menampilkan {LIMIT} request terbaru.</p>}
          </>
        )}
      </section>
    </div>
  );
}

async function AdminRequests({ filter }: { filter: FilterKey }) {
  const supabase = await createClient();
  let query = supabase.from("requests").select(SELECT).limit(LIMIT);
  if (filter === "belum") query = query.eq("status", "belum").order("created_at", { ascending: true });
  else if (filter === "selesai") query = query.eq("status", "selesai").order("completed_at", { ascending: false });
  else query = query.order("created_at", { ascending: false });

  const { data, error } = await query;
  if (error) throw new Error(`Gagal memuat request: ${error.message}`);
  const requests = (data ?? []) as unknown as RequestRow[];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Request karyawan</h1>
        <RefreshButton />
      </div>
      <nav aria-label="Filter request" className="flex flex-wrap gap-2">
        {FILTERS.map((x) => (
          <Link
            key={x.key}
            href={x.key === "belum" ? "/request" : `/request?f=${x.key}`}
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
        <EmptyState
          title="Tidak ada request di sini"
          hint={filter === "belum" ? "Semua request sudah selesai." : "Belum ada request yang cocok dengan filter ini."}
        />
      ) : (
        <>
          <RequestList requests={requests} showRequester />
          {requests.length === LIMIT && <p className="text-sm text-muted">Menampilkan {LIMIT} request teratas.</p>}
        </>
      )}
    </div>
  );
}
