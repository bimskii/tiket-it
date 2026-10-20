"use server";

import { revalidatePath } from "next/cache";
import { getAdminOrNull } from "@/lib/auth";
import { friendlyDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import { categorySchema, categoryUpdateSchema, toFieldErrors, type FormState } from "@/lib/validation";

export async function createCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getAdminOrNull())) return { message: "Hanya admin yang dapat mengelola kategori." };
  const parsed = categorySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values: { name: String(formData.get("name") ?? "") } };

  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({ name: parsed.data.name });
  if (error) {
    return {
      message: error.code === "23505" ? "Kategori dengan nama itu sudah ada." : friendlyDbError(error),
      values: { name: parsed.data.name },
    };
  }
  revalidatePath("/pengaturan/kategori-tiket");
  return { ok: true, message: "Kategori ditambahkan." };
}

export async function updateCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getAdminOrNull())) return { message: "Hanya admin yang dapat mengelola kategori." };
  const parsed = categoryUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .update({ name: parsed.data.name, is_active: parsed.data.is_active === "true" })
    .eq("id", parsed.data.id)
    .select("id");
  if (error) {
    return { message: error.code === "23505" ? "Kategori dengan nama itu sudah ada." : friendlyDbError(error) };
  }
  if (!data?.length) return { message: "Kategori tidak ditemukan." };
  revalidatePath("/pengaturan/kategori-tiket");
  return { ok: true, message: "Tersimpan." };
}
