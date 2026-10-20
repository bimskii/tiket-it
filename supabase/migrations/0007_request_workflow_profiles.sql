-- =============================================================================
-- 0007_request_workflow_profiles.sql
-- (1) Alur terima/tolak/selesai pada request  (2) Profil pengguna: no. HP & divisi
-- Jalankan SETELAH 0006 selesai dijalankan.
-- =============================================================================

-- ---------- (1) Alur request ----------
alter table public.requests alter column status set default 'menunggu';

alter table public.requests
  add column decided_at timestamptz,
  add column decided_by uuid references public.profiles (id) on delete set null,
  -- Request yang ditolak wajib punya alasan (catatan admin), dan alasan itu tidak bisa dikosongkan.
  add constraint requests_rejected_needs_note
    check (status <> 'ditolak' or (admin_note is not null and char_length(btrim(admin_note)) > 0));

-- Pemohon boleh menambah foto selama request belum diputuskan atau sedang dikerjakan.
create or replace function public.can_write_request(p_request uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.requests r
    where r.id = p_request
      and (public.is_admin()
           or (r.created_by = (select auth.uid()) and r.status in ('menunggu', 'diterima')))
  );
$$;

create or replace function public.requests_before_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();

  if new.status is distinct from old.status then
    -- Hanya request yang sudah diterima yang bisa diselesaikan.
    if new.status = 'selesai' and old.status <> 'diterima' then
      raise exception 'Request hanya dapat diselesaikan setelah diterima.' using errcode = 'P0001';
    end if;

    new.completed_at := case when new.status = 'selesai' then now() else null end;

    -- Siapa dan kapan memutuskan. Membuka kembali request selesai tidak menimpa keputusan awal.
    if new.status in ('diterima', 'ditolak') and old.status <> 'selesai' then
      new.decided_at := now();
      new.decided_by := (select auth.uid());
    elsif new.status = 'menunggu' then
      new.decided_at := null;
      new.decided_by := null;
    end if;
  end if;

  if new.admin_note is distinct from old.admin_note then
    if new.admin_note is null then
      new.admin_note_at := null;
      new.admin_note_by := null;
    else
      new.admin_note_at := now();
      new.admin_note_by := (select auth.uid());
    end if;
  end if;
  return new;
end;
$$;

-- ---------- (2) Profil ----------
alter table public.profiles
  add column phone    text check (phone is null or phone ~ '^\+?[0-9]{8,15}$'),
  add column division text check (division is null or char_length(btrim(division)) between 2 and 80),
  add constraint profiles_full_name_len
    check (full_name is null or char_length(btrim(full_name)) between 2 and 100) not valid;

-- Pengguna boleh mengisi profilnya sendiri. Email dan peran TIDAK termasuk (email dari akun yang didaftarkan admin).
grant update (full_name, phone, division) on public.profiles to authenticated;

create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Kebijakan "update sendiri" menyentuh seluruh baris, jadi perubahan peran dijaga di trigger:
-- pengguna yang sedang login dan bukan admin tidak boleh mengubah peran (termasuk perannya sendiri).
-- Eksekusi tanpa login (SQL Editor, untuk membuat admin pertama) tetap diizinkan.
create or replace function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is not null
     and new.role is distinct from old.role
     and not public.is_admin() then
    raise exception 'Hanya admin yang dapat mengubah peran.' using errcode = 'P0001';
  end if;

  if old.role = 'admin' and new.role <> 'admin'
     and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception 'Tidak bisa menurunkan admin terakhir. Jadikan pengguna lain admin terlebih dahulu.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;
