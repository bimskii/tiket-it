"use client";

import { useEffect } from "react";

export const UNREAD_EVENT = "unread:changed";

/**
 * Dipasang di halaman detail tiket. Server menandai tiket "sudah dibaca" saat halaman dirender;
 * komponen ini baru aktif SETELAH halaman tampil di browser, jadi urutannya pasti:
 * tandai dibaca -> beri tahu menu -> menu mengambil ulang hitungan. Tanpa ini, menu bisa mengambil
 * hitungan lebih awal (saat URL berganti, sebelum halaman selesai dirender) dan angkanya tertinggal.
 */
export function UnreadSync({ ticketId }: { ticketId: string }) {
  useEffect(() => {
    window.dispatchEvent(new Event(UNREAD_EVENT));
  }, [ticketId]);
  return null;
}
