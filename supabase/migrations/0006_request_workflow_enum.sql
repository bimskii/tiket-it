-- =============================================================================
-- 0006_request_workflow_enum.sql  -  Status baru untuk request
-- JALANKAN FILE INI SENDIRIAN, lalu jalankan 0007 di eksekusi terpisah.
-- (Postgres tidak mengizinkan nilai enum yang baru ditambah dipakai di transaksi yang sama.)
--
-- Alur baru: menunggu -> diterima -> selesai, atau menunggu -> ditolak.
-- Request lama berstatus 'belum' otomatis menjadi 'menunggu'.
-- =============================================================================

alter type public.request_status rename value 'belum' to 'menunggu';
alter type public.request_status add value if not exists 'diterima' before 'selesai';
alter type public.request_status add value if not exists 'ditolak' after 'diterima';
