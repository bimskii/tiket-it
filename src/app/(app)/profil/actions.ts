"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { friendlyDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import { adminProfileSchema, employeeProfileSchema, toFieldErrors, type FormState } from "@/lib/validation";

const str = (v: FormDataEntryValue | undefined) => (typeof v === "string" ? v : "");

export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  // Admin hanya nama + nomor telepon. Schema membuang kolom lain (email, peran, divisi) dari input.
  const schema = user.role === "admin" ? adminProfileSchema : employeeProfileSchema;
  const raw = Object.fromEntries(formData);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return {
      fieldErrors: toFieldErrors(parsed.error),
      values: { full_name: str(raw.full_name), phone: str(raw.phone), division: str(raw.division) },
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id).select("id");
  if (error) return { message: friendlyDbError(error) };
  if (!data?.length) return { message: "Profil tidak ditemukan." };

  revalidatePath("/", "layout"); // nama di header dan banner "lengkapi profil" ikut diperbarui
  return { ok: true, message: "Profil disimpan." };
}
