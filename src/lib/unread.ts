import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type UnreadSummary = {
  /** ID tiket yang punya balasan baru bagi pengguna saat ini. */
  ids: string[];
  /** Jumlah tiket buatan sendiri yang punya balasan baru (untuk menu "Tiket saya"). */
  own: number;
  /** Jumlah tiket orang lain yang punya balasan baru (untuk menu "Antrean"). */
  other: number;
};

type Row = { ticket_id: string; is_own: boolean };

/** Best-effort: kegagalan notifikasi tidak boleh membuat halaman utama gagal dimuat. */
export const getUnread = cache(async (): Promise<UnreadSummary> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_unread_tickets");
  if (error || !data) {
    if (error) console.error("[unread]", error.code, error.message);
    return { ids: [], own: 0, other: 0 };
  }
  const rows = data as Row[];
  return {
    ids: rows.map((r) => r.ticket_id),
    own: rows.filter((r) => r.is_own).length,
    other: rows.filter((r) => !r.is_own).length,
  };
});
