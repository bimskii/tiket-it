-- =============================================================================
-- 0005_request_notes.sql  -  Catatan admin pada request (terlihat oleh pemohon)
-- Satu catatan per request; admin dapat mengubah atau mengosongkannya.
-- =============================================================================

alter table public.requests
  add column admin_note    text
    check (admin_note is null or char_length(btrim(admin_note)) between 1 and 2000),
  add column admin_note_at timestamptz,
  add column admin_note_by uuid references public.profiles (id) on delete set null;

-- Hanya admin yang bisa mengubah (kebijakan UPDATE pada requests sudah khusus admin).
-- admin_note_at dan admin_note_by tidak diberi hak ubah: diisi trigger agar tidak bisa dipalsukan.
grant update (admin_note) on public.requests to authenticated;

create or replace function public.requests_before_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  if new.status = 'selesai' and old.status <> 'selesai' then
    new.completed_at = now();
  elsif new.status = 'belum' then
    new.completed_at = null;
  end if;

  if new.admin_note is distinct from old.admin_note then
    if new.admin_note is null then
      new.admin_note_at = null;
      new.admin_note_by = null;
    else
      new.admin_note_at = now();
      new.admin_note_by = (select auth.uid());
    end if;
  end if;
  return new;
end;
$$;
