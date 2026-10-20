import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { RequestForm } from "../request-form";

export const metadata: Metadata = { title: "Buat request" };

export default async function NewRequestPage() {
  const user = await requireUser();
  if (user.role === "admin") redirect("/dashboard?tab=request");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("request_categories")
    .select("id, name")
    .eq("is_active", true)
    .order("name");
  if (error) throw new Error(`Gagal memuat kategori request: ${error.message}`);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Buat request</h1>
        <p className="mt-1 text-sm text-muted">
          Ajukan penggantian hardware atau peripheral, atau permintaan maintenance perangkat. Nama dan divisi diisi dari profil Anda. Untuk kendala yang perlu ditangani segera, gunakan menu Tiket saya.
        </p>
      </div>
      {data && data.length > 0 ? (
        <RequestForm
          categories={data}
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
    </div>
  );
}
