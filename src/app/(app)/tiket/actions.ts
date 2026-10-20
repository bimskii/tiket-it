"use server";

import { revalidatePath } from "next/cache";
import { getAdminOrNull, getCurrentUser } from "@/lib/auth";
import { friendlyDbError } from "@/lib/db-errors";
import { createClient } from "@/lib/supabase/server";
import {
  assignSchema,
  commentSchema,
  statusSchema,
  ticketSchema,
  toFieldErrors,
  type FormState,
} from "@/lib/validation";

const SESSION_ENDED = "Sesi Anda telah berakhir. Silakan masuk kembali.";
const NOT_ALLOWED = "Tiket tidak ditemukan atau Anda tidak berhak melakukan tindakan ini.";

function refresh(ticketId?: string) {
  revalidatePath("/tiket");
  revalidatePath("/dashboard");
  if (ticketId) revalidatePath(`/tiket/${ticketId}`);
}

/** Dipanggil langsung dari form klien (bukan useActionState) agar lampiran bisa diunggah setelahnya. */
export async function createTicketAction(formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: SESSION_ENDED };

  const parsed = ticketSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tickets")
    .insert({ ...parsed.data, created_by: user.id })
    .select("id")
    .single();
  if (error) {
    // RLS menolak kategori nonaktif; beri pesan yang lebih berguna daripada "tidak ada izin".
    const message =
      error.code === "42501" ? "Tiket tidak dapat dibuat. Pastikan kategori yang dipilih masih aktif." : friendlyDbError(error);
    return { message };
  }
  refresh();
  return { ok: true, ticketId: data.id };
}

export async function addCommentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { message: SESSION_ENDED };

  const parsed = commentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase
    .from("ticket_comments")
    .insert({ ticket_id: parsed.data.ticket_id, author_id: user.id, body: parsed.data.body });
  if (error) {
    return {
      message:
        error.code === "42501"
          ? "Balasan tidak dapat dikirim. Tiket mungkin sudah ditutup atau bukan milik Anda."
          : friendlyDbError(error),
    };
  }
  refresh(parsed.data.ticket_id);
  return { ok: true, message: "Balasan terkirim." };
}

export async function updateStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await getAdminOrNull();
  if (!admin) return { message: "Hanya admin yang dapat mengubah status." };

  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tickets")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.ticket_id)
    .select("id");
  if (error) return { message: friendlyDbError(error) };
  if (!data?.length) return { message: NOT_ALLOWED };

  refresh(parsed.data.ticket_id);
  return { ok: true, message: "Status diperbarui." };
}

export async function assignTicketAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await getAdminOrNull();
  if (!admin) return { message: "Hanya admin yang dapat mengatur penugasan." };

  const parsed = assignSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error) };
  const { ticket_id, assignee } = parsed.data;

  const supabase = await createClient();
  const { data: current, error: readError } = await supabase
    .from("tickets")
    .select("status, assigned_to")
    .eq("id", ticket_id)
    .maybeSingle();
  if (readError) return { message: friendlyDbError(readError) };
  if (!current) return { message: NOT_ALLOWED };

  const assigned_to = assignee === "self" ? admin.id : assignee === "none" ? null : assignee;
  // Menugaskan tiket baru otomatis memindahkannya ke "Diproses".
  const patch: { assigned_to: string | null; status?: "diproses" } = { assigned_to };
  if (assigned_to && current.status === "baru") patch.status = "diproses";

  let query = supabase.from("tickets").update(patch).eq("id", ticket_id);
  // "Ambil tiket" hanya berhasil jika belum ada yang mengambilnya (mencegah saling menimpa).
  if (assignee === "self") query = query.is("assigned_to", null);
  const { data, error } = await query.select("id");
  if (error) return { message: friendlyDbError(error) };
  if (!data?.length) {
    return {
      message:
        assignee === "self" ? "Tiket ini sudah diambil teknisi lain. Muat ulang halaman." : NOT_ALLOWED,
    };
  }

  refresh(ticket_id);
  return {
    ok: true,
    message: assigned_to ? (assignee === "self" ? "Tiket Anda ambil." : "Penugasan disimpan.") : "Penugasan dibatalkan.",
  };
}
