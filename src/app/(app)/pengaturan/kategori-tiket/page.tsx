import type { Metadata } from "next";
import { EmptyState } from "@/components/empty-state";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";
import { CategoryCreateForm, CategoryRow } from "./category-forms";

export const metadata: Metadata = { title: "Kategori tiket" };

export default async function CategoriesPage() {
  await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("id, name, is_active").order("name");
  if (error) throw new Error(`Gagal memuat kategori: ${error.message}`);
  const categories = (data ?? []) as Category[];

  return (
    <div className="max-w-2xl space-y-5">
      <h2 className="text-lg font-semibold">Kategori tiket</h2>
      <p className="text-sm text-muted">
        Kategori nonaktif tidak muncul di formulir tiket baru, tetapi tiket lama tetap menampilkannya. Kategori tidak dihapus agar riwayat tiket tetap utuh.
      </p>
      <CategoryCreateForm />
      {categories.length === 0 ? (
        <EmptyState title="Belum ada kategori" hint="Tambahkan kategori pertama agar karyawan dapat membuat tiket." />
      ) : (
        <div className="panel divide-y divide-line">
          {categories.map((c) => <CategoryRow key={c.id} category={c} />)}
        </div>
      )}
    </div>
  );
}
