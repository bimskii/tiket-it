"use server";

import { revalidatePath } from "next/cache";
import { getAdminOrNull, getCurrentUser } from "@/lib/auth";
import { friendlyDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import {
  requestNoteSchema,
  requestSchema,
  requestStatusSchema,
  toFieldErrors,
  type FormState,
} from "@/lib/validation";

/** Dipanggil langsung dari form klien agar foto bisa diunggah setelah request tercatat. */
export async function createRequestAction(formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: "Sesi Anda telah berakhir. Silakan masuk kembali." };

  const parsed = requestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .insert({ ...parsed.data, created_by: user.id })
    .select("id, request_number")
    .single();
  if (error) {
    return {
      message:
        error.code === "42501"
          ? "Request tidak dapat dikirim. Pastikan kategori yang dipilih masih aktif."
          : friendlyDbError(error),
    };
  }
  revalidatePath("/request");
  return { ok: true, requestId: data.id, requestNumber: data.request_number };
}

export async function updateRequestStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getAdminOrNull())) return { message: "Hanya admin yang dapat mengubah status request." };

  const parsed = requestStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.request_id)
    .select("id");
  if (error) return { message: friendlyDbError(error) };
  if (!data?.length) return { message: "Request tidak ditemukan atau Anda tidak berhak mengubahnya." };

  revalidatePath("/request");
  revalidatePath(`/request/${parsed.data.request_id}`);
  return { ok: true, message: parsed.data.status === "selesai" ? "Request ditandai selesai." : "Request dikembalikan ke belum selesai." };
}

export async function updateRequestNoteAction(_prev: FormState, formData: FormData): Promise<FormState> {
  if (!(await getAdminOrNull())) return { message: "Hanya admin yang dapat menulis catatan." };

  const parsed = requestNoteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { fieldErrors: toFieldErrors(parsed.error), values: { note: String(formData.get("note") ?? "") } };
  }

  const note = parsed.data.note === "" ? null : parsed.data.note;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("requests")
    .update({ admin_note: note })
    .eq("id", parsed.data.request_id)
    .select("id");
  if (error) return { message: friendlyDbError(error) };
  if (!data?.length) return { message: "Request tidak ditemukan atau Anda tidak berhak mengubahnya." };

  revalidatePath("/request");
  revalidatePath(`/request/${parsed.data.request_id}`);
  return { ok: true, message: note ? "Catatan disimpan." : "Catatan dihapus." };
}
