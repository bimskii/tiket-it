import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
import { RequestList } from "@/components/request-list";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { RequestRow } from "@/lib/types";

export const metadata: Metadata = { title: "Request" };

const SELECT =
  "id, request_number, requester_name, division, status, created_at, updated_at, completed_at, admin_note_at, category:request_categories(name)";
const LIMIT = 100;

export default async function RequestPage() {
  const user = await requireUser();
  // Admin mengelola request di tab Request pada Dashboard.
  if (user.role === "admin") redirect("/dashboard?tab=request");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .select(SELECT)
    .eq("created_by", user.id)
    .order("created_at", { ascending: false })
    .limit(LIMIT);
  if (error) throw new Error(`Gagal memuat request: ${error.message}`);
  const requests = (data ?? []) as unknown as RequestRow[];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Request saya</h1>
        <div className="flex items-center gap-2">
          <RefreshButton />
          <Link href="/request/baru" className="btn btn-primary">Buat request</Link>
        </div>
      </div>
      {requests.length === 0 ? (
        <EmptyState
          title="Anda belum mengirim request"
          hint="Ajukan penggantian hardware atau peripheral, atau maintenance perangkat. Statusnya akan tampil di sini."
          action={<Link href="/request/baru" className="btn btn-primary">Buat request pertama</Link>}
        />
      ) : (
        <>
          <RequestList requests={requests} />
          {requests.length === LIMIT && <p className="text-sm text-muted">Menampilkan {LIMIT} request terbaru.</p>}
        </>
      )}
    </div>
  );
}
