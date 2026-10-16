-- =============================================================================
-- 0002_storage.sql  -  Bucket privat untuk lampiran tiket + kebijakan akses
-- Path objek WAJIB berbentuk  <ticket_id>/<uuid>.<png|jpg|webp|pdf|txt>
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'ticket-attachments', 'ticket-attachments', false,
  5242880,  -- 5 MB, dipaksa oleh Supabase di sisi server
  array['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'text/plain']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- CASE menjamin regex dicek lebih dulu sebelum folder di-cast ke uuid.
create policy "lampiran_baca" on storage.objects for select to authenticated
using (
  bucket_id = 'ticket-attachments'
  and case
        when name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp|pdf|txt)$'
        then public.can_access_ticket(((storage.foldername(name))[1])::uuid)
        else false
      end
);

create policy "lampiran_unggah" on storage.objects for insert to authenticated
with check (
  bucket_id = 'ticket-attachments'
  and case
        when name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp|pdf|txt)$'
        then public.can_write_ticket(((storage.foldername(name))[1])::uuid)
        else false
      end
);
-- Sengaja tanpa kebijakan UPDATE/DELETE: lampiran yang sudah diunggah tidak bisa ditimpa atau dihapus dari klien.
