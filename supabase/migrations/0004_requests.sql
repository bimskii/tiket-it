-- =============================================================================
-- 0004_requests.sql  -  Request perangkat dari karyawan (penggantian hardware,
-- peripheral, atau maintenance). Terpisah dari tiket. Status: belum / selesai.
-- =============================================================================

create type public.request_status as enum ('belum', 'selesai');

create table public.request_categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 60),
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index request_categories_name_unique on public.request_categories (lower(name));

create sequence public.request_number_seq;

create table public.requests (
  id             uuid primary key default gen_random_uuid(),
  request_number text not null unique
                 default ('REQ-' || lpad(nextval('public.request_number_seq')::text, 6, '0')),
  requester_name text not null check (char_length(btrim(requester_name)) between 2 and 100),
  division       text not null check (char_length(btrim(division)) between 2 and 80),
  category_id    uuid not null references public.request_categories (id) on delete restrict,
  description    text not null check (char_length(description) between 10 and 5000),
  status         public.request_status not null default 'belum',
  created_by     uuid not null references public.profiles (id) on delete restrict,
  completed_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index requests_created_by_idx on public.requests (created_by, created_at desc);
create index requests_status_idx     on public.requests (status, created_at desc);
create index requests_category_idx   on public.requests (category_id);

create table public.request_attachments (
  id           uuid primary key default gen_random_uuid(),
  request_id   uuid not null references public.requests (id) on delete cascade,
  uploader_id  uuid not null references public.profiles (id) on delete restrict,
  storage_path text not null unique,
  file_name    text not null check (char_length(file_name) between 1 and 200),
  mime_type    text not null check (mime_type in ('image/png', 'image/jpeg', 'image/webp')),
  size_bytes   integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  created_at   timestamptz not null default now(),
  check (storage_path like request_id::text || '/%')
);
create index request_attachments_request_idx on public.request_attachments (request_id);

-- ---------- Fungsi bantu ----------
create function public.can_access_request(p_request uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.requests r
    where r.id = p_request
      and (r.created_by = (select auth.uid()) or public.is_admin())
  );
$$;

-- Boleh menambah foto: admin, atau pemilik selama request belum selesai.
create function public.can_write_request(p_request uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.requests r
    where r.id = p_request
      and (public.is_admin()
           or (r.created_by = (select auth.uid()) and r.status = 'belum'))
  );
$$;

revoke execute on function public.can_access_request(uuid) from public, anon;
revoke execute on function public.can_write_request(uuid)  from public, anon;
grant  execute on function public.can_access_request(uuid) to authenticated;
grant  execute on function public.can_write_request(uuid)  to authenticated;

-- ---------- Trigger ----------
-- updated_at + completed_at mengikuti perubahan status (tidak bisa dipalsukan dari klien).
create function public.requests_before_update() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  if new.status = 'selesai' and old.status <> 'selesai' then
    new.completed_at = now();
  elsif new.status = 'belum' then
    new.completed_at = null;
  end if;
  return new;
end;
$$;
create trigger requests_before_update
  before update on public.requests
  for each row execute function public.requests_before_update();

-- ---------- Hak akses tabel/kolom ----------
revoke all on public.request_categories, public.requests, public.request_attachments
  from anon, authenticated;

grant select, insert (name), update (name, is_active) on public.request_categories to authenticated;
-- Pemohon hanya mengisi kolom ini; status dan completed_at tidak bisa diisi saat INSERT.
grant select, insert (requester_name, division, category_id, description, created_by)
  on public.requests to authenticated;
grant update (status) on public.requests to authenticated;
grant select, insert (request_id, uploader_id, storage_path, file_name, mime_type, size_bytes)
  on public.request_attachments to authenticated;
grant usage on sequence public.request_number_seq to authenticated;

-- ---------- RLS ----------
alter table public.request_categories  enable row level security;
alter table public.requests            enable row level security;
alter table public.request_attachments enable row level security;

create policy request_categories_select on public.request_categories for select to authenticated using (true);
create policy request_categories_insert_admin on public.request_categories for insert to authenticated
  with check ((select public.is_admin()));
create policy request_categories_update_admin on public.request_categories for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy requests_select on public.requests for select to authenticated
  using (created_by = (select auth.uid()) or (select public.is_admin()));
create policy requests_insert_own on public.requests for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (select 1 from public.request_categories c where c.id = category_id and c.is_active)
  );
create policy requests_update_admin on public.requests for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy request_attachments_select on public.request_attachments for select to authenticated
  using (public.can_access_request(request_id));
create policy request_attachments_insert on public.request_attachments for insert to authenticated
  with check (uploader_id = (select auth.uid()) and public.can_write_request(request_id));

-- ---------- Bucket foto (privat, 5 MB, hanya PNG/JPG/WEBP) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'request-attachments', 'request-attachments', false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Path wajib: <request_id>/<uuid>.<png|jpg|webp>. CASE menjamin regex dicek sebelum cast uuid.
create policy "request_foto_baca" on storage.objects for select to authenticated
using (
  bucket_id = 'request-attachments'
  and case
        when name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$'
        then public.can_access_request(((storage.foldername(name))[1])::uuid)
        else false
      end
);
create policy "request_foto_unggah" on storage.objects for insert to authenticated
with check (
  bucket_id = 'request-attachments'
  and case
        when name ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|webp)$'
        then public.can_write_request(((storage.foldername(name))[1])::uuid)
        else false
      end
);
-- Tanpa kebijakan UPDATE/DELETE: foto yang sudah diunggah tidak bisa ditimpa atau dihapus dari klien.

-- ---------- Data awal: kategori request ----------
insert into public.request_categories (name) values
  ('Penggantian hardware'),
  ('Penggantian peripheral'),
  ('Maintenance perangkat'),
  ('Lainnya')
on conflict do nothing;
