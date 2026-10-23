"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getAdminOrNull } from "@/lib/auth";
import { friendlyDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import { handoverSchema, toFieldErrors, type FormState } from "@/lib/validation";

/** Dipanggil langsung dari form klien. Ada field `id` bila mengedit; tanpa `id` berarti membuat baru. */
export async function saveHandoverAction(formData: FormData): Promise<FormState> {
  const admin = await getAdminOrNull();
  if (!admin) return { message: "Hanya admin yang dapat mengelola form serah terima." };

  const fields: Record<string, FormDataEntryValue> = Object.fromEntries(formData);
  const parsed = handoverSchema.safeParse({ ...fields, accessories: formData.getAll("accessories") });
  const errors = parsed.success ? {} : toFieldErrors(parsed.error);

  // "Lainnya" wajib dijelaskan. Dicek terpisah agar pesannya muncul bersama error lain.
  if (fields.purpose === "lainnya" && !String(fields.purpose_other ?? "").trim() && !errors.purpose_other) {
    errors.purpose_other = "Jelaskan tujuan serah terima lainnya.";
  }
  if (!parsed.success || Object.keys(errors).length > 0) return { fieldErrors: errors };

  const d = parsed.data;
  const payload = {
    ...d,
    accessories: [...new Set(d.accessories)],
    purpose_other: d.purpose === "lainnya" ? d.purpose_other : null,
  };

  const supabase = await createClient();
  const rawId = formData.get("id");
  const id = typeof rawId === "string" && rawId !== "" ? rawId : null;

  if (id) {
    if (!z.uuid().safeParse(id).success) return { message: "Form tidak ditemukan." };
    const { data, error } = await supabase.from("handovers").update(payload).eq("id", id).select("id");
    if (error) return { message: friendlyDbError(error) };
    if (!data?.length) return { message: "Form tidak ditemukan atau sudah dihapus." };
    revalidatePath("/dashboard");
    revalidatePath(`/serah-terima/${id}`);
    return { ok: true, handoverId: id, message: "Perubahan disimpan." };
  }

  const { data, error } = await supabase
    .from("handovers")
    .insert({ ...payload, created_by: admin.id })
    .select("id")
    .single();
  if (error) return { message: friendlyDbError(error) };
  revalidatePath("/dashboard");
  return { ok: true, handoverId: data.id };
}

export async function deleteHandoverAction(formData: FormData): Promise<void> {
  const admin = await getAdminOrNull();
  if (!admin) redirect("/tiket");

  const id = String(formData.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) redirect("/dashboard?tab=serah-terima");

  const supabase = await createClient();
  const { error } = await supabase.from("handovers").delete().eq("id", id);
  if (error) throw new Error(friendlyDbError(error));

  revalidatePath("/dashboard");
  redirect("/dashboard?tab=serah-terima");
}
