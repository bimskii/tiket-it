import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";
import { RequestCategoryCreateForm, RequestCategoryRow } from "./category-forms";

export const metadata: Metadata = { title: "Kategori request" };

export default async function RequestCategoriesPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("request_categories").select("id, name, is_active").order("name");
  if (error) throw new Error(`Gagal memuat kategori request: ${error.message}`);
  const categories = (data ?? []) as Category[];

  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-xl font-semibold">Kategori request</h1>
      <p className="text-sm text-muted">
        Kategori yang dipilih karyawan di form Request. Kategori nonaktif tidak muncul di form, tetapi request lama tetap menampilkannya. Kategori tidak dihapus agar riwayat request tetap utuh.
      </p>
      <RequestCategoryCreateForm />
      {categories.length === 0 ? (
        <EmptyState title="Belum ada kategori request" hint="Tambahkan kategori pertama agar karyawan dapat mengirim request." />
      ) : (
        <div className="panel divide-y divide-line">
          {categories.map((c) => <RequestCategoryRow key={c.id} category={c} />)}
        </div>
      )}
    </div>
  );
}
