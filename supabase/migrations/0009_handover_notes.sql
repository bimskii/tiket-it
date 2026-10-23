-- =============================================================================
-- 0009_handover_notes.sql  -  Kolom catatan pada form serah terima
-- Maksimal 300 karakter agar formulir cetak tetap muat satu halaman.
-- =============================================================================

alter table public.handovers
  add column notes text check (notes is null or char_length(btrim(notes)) between 1 and 300);

-- Hak akses per kolom: kolom baru harus diberi izin secara eksplisit.
grant insert (notes) on public.handovers to authenticated;
grant update (notes) on public.handovers to authenticated;
