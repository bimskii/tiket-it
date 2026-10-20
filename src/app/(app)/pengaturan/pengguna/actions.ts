"use server";

import { revalidatePath } from "next/cache";
import { getAdminOrNull } from "@/lib/auth";
import { friendlyDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import { roleSchema, toFieldErrors, type FormState } from "@/lib/validation";

export async function setRoleAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await getAdminOrNull();
  if (!admin) return { message: "Hanya admin yang dapat mengubah peran." };

  const parsed = roleSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  if (parsed.data.user_id === admin.id) return { message: "Anda tidak dapat mengubah peran akun sendiri." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsed.data.user_id)
    .select("id");
  if (error) return { message: friendlyDbError(error) };
  if (!data?.length) return { message: "Pengguna tidak ditemukan." };

  revalidatePath("/pengaturan/pengguna");
  return { ok: true, message: "Peran diperbarui." };
}
