import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/empty-state";
import { CreateTicketForm } from "./create-ticket-form";

export const metadata: Metadata = { title: "Buat tiket" };

export default async function NewTicketPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, name")
    .eq("is_active", true)
    .order("name");
  if (error) throw new Error(`Gagal memuat kategori: ${error.message}`);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-xl font-semibold">Buat tiket</h1>
      {data && data.length > 0 ? (
        <CreateTicketForm categories={data} userId={user.id} />
      ) : (
        <EmptyState
          title="Belum ada kategori aktif"
          hint="Tiket belum dapat dibuat karena admin belum menyiapkan kategori. Hubungi tim IT."
        />
      )}
    </div>
  );
}
