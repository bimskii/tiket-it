"use server";

import { revalidatePath } from "next/cache";
import { getAdminOrNull } from "@/lib/auth";
import { friendlyDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import { categorySchema, categoryUpdateSchema, toFieldErrors, type FormState } from "@/lib/validation";

const NOT_ADMIN = "Hanya admin yang dapat mengelola kategori request.";
const DUPLICATE = "Kategori request dengan nama itu sudah ada.";

export async function createRequestCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getAdminOrNull())) return { message: NOT_ADMIN };
  const parsed = categorySchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values: { name: String(formData.get("name") ?? "") } };

  const supabase = await createClient();
  const { error } = await supabase.from("request_categories").insert({ name: parsed.data.name });
  if (error) {
    return { message: error.code === "23505" ? DUPLICATE : friendlyDbError(error), values: { name: parsed.data.name } };
  }
  revalidatePath("/pengaturan/kategori-request");
  revalidatePath("/request");
  return { ok: true, message: "Kategori request ditambahkan." };
}

export async function updateRequestCategoryAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getAdminOrNull())) return { message: NOT_ADMIN };
  const parsed = categoryUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("request_categories")
    .update({ name: parsed.data.name, is_active: parsed.data.is_active === "true" })
    .eq("id", parsed.data.id)
    .select("id");
  if (error) return { message: error.code === "23505" ? DUPLICATE : friendlyDbError(error) };
  if (!data?.length) return { message: "Kategori request tidak ditemukan." };
  revalidatePath("/pengaturan/kategori-request");
  revalidatePath("/request");
  return { ok: true, message: "Tersimpan." };
}
