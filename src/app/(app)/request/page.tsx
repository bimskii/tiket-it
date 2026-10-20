import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
import { RequestList } from "@/components/request-list";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { RequestRow } from "@/lib/types";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Request" };

const SELECT =
  "id, request_number, requester_name, division, status, created_at, updated_at, completed_at, admin_note_at, category:request_categories(name)";
const LIMIT = 100;

export default async function RequestPage() {
  const user = await requireUser();
  // Admin mengelola request di tab Request pada Dashboard.
  if (user.role === "admin") redirect("/dashboard?tab=request");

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
            Ajukan penggantian hardware atau peripheral, atau permintaan maintenance perangkat. Nama dan divisi diisi dari profil Anda. Untuk kendala yang perlu ditangani segera, gunakan menu Tiket saya.
          </p>
        </div>
        {categories.length > 0 ? (
          <RequestForm
            categories={categories}
            userId={user.id}
            defaultName={user.full_name?.trim() ?? ""}
            defaultDivision={user.division?.trim() ?? ""}
          />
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
