-- =============================================================================
-- 0001_init.sql  -  Skema, trigger, indeks, dan kebijakan RLS untuk Tiket IT
-- Jalankan sekali di Supabase (SQL Editor atau `supabase db push`).
-- =============================================================================

-- ---------- Tipe enum ----------
create type public.user_role       as enum ('user', 'admin');
create type public.ticket_status   as enum ('baru', 'diproses', 'menunggu', 'selesai', 'ditutup');
-- Urutan enum = urutan prioritas, sehingga ORDER BY priority DESC menaruh 'mendesak' di atas.
create type public.ticket_priority as enum ('rendah', 'sedang', 'tinggi', 'mendesak');

-- ---------- Tabel ----------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  full_name  text,
  role       public.user_role not null default 'user',
  created_at timestamptz not null default now()
);

create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 2 and 60),
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index categories_name_unique on public.categories (lower(name));

create sequence public.ticket_number_seq;

create table public.tickets (
  id            uuid primary key default gen_random_uuid(),
  ticket_number text not null unique
                default ('TKT-' || lpad(nextval('public.ticket_number_seq')::text, 6, '0')),
  title         text not null check (char_length(title) between 5 and 150),
  description   text not null check (char_length(description) between 10 and 5000),
  category_id   uuid not null references public.categories (id) on delete restrict,
  priority      public.ticket_priority not null default 'sedang',
  status        public.ticket_status   not null default 'baru',
  created_by    uuid not null references public.profiles (id) on delete restrict,
  assigned_to   uuid references public.profiles (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index tickets_created_by_idx  on public.tickets (created_by, created_at desc);
create index tickets_queue_idx       on public.tickets (status, priority desc, created_at);
create index tickets_assigned_to_idx on public.tickets (assigned_to) where assigned_to is not null;
create index tickets_category_idx    on public.tickets (category_id);

create table public.ticket_comments (
  id         uuid primary key default gen_random_uuid(),
  ticket_id  uuid not null references public.tickets (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete restrict,
  body       text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now()
);
create index ticket_comments_ticket_idx on public.ticket_comments (ticket_id, created_at);
create index ticket_comments_author_idx on public.ticket_comments (author_id);

-- Riwayat perubahan. Hanya diisi oleh trigger (tidak ada kebijakan INSERT untuk klien).
create table public.ticket_events (
  id         uuid primary key default gen_random_uuid(),
  ticket_id  uuid not null references public.tickets (id) on delete cascade,
  actor_id   uuid references public.profiles (id) on delete set null,
  kind       text not null check (kind in ('dibuat', 'status', 'penugasan')),
  from_value text,
  to_value   text,
  created_at timestamptz not null default now()
);
create index ticket_events_ticket_idx on public.ticket_events (ticket_id, created_at);

create table public.ticket_attachments (
  id          uuid primary key default gen_random_uuid(),
  ticket_id   uuid not null references public.tickets (id) on delete cascade,
  uploader_id uuid not null references public.profiles (id) on delete restrict,
  storage_path text not null unique,
  file_name   text not null check (char_length(file_name) between 1 and 200),
  mime_type   text not null check (mime_type in ('image/png','image/jpeg','image/webp','application/pdf','text/plain')),
  size_bytes  integer not null check (size_bytes > 0 and size_bytes <= 5242880),
  created_at  timestamptz not null default now(),
  check (storage_path like ticket_id::text || '/%')
);
create index ticket_attachments_ticket_idx on public.ticket_attachments (ticket_id);

-- ---------- Fungsi bantu (dipakai kebijakan RLS) ----------
-- SECURITY DEFINER + search_path kosong: aman dari pembajakan search_path dan tidak memicu rekursi RLS.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

-- Boleh melihat tiket: pembuat atau admin.
create function public.can_access_ticket(p_ticket uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tickets t
    where t.id = p_ticket
      and (t.created_by = (select auth.uid()) or public.is_admin())
  );
$$;

-- Boleh membalas/mengunggah: admin, atau pembuat selama tiket belum ditutup.
create function public.can_write_ticket(p_ticket uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.tickets t
    where t.id = p_ticket
      and (public.is_admin()
           or (t.created_by = (select auth.uid()) and t.status <> 'ditutup'))
  );
$$;

revoke execute on function public.is_admin()               from public, anon;
revoke execute on function public.can_access_ticket(uuid)  from public, anon;
revoke execute on function public.can_write_ticket(uuid)   from public, anon;
grant  execute on function public.is_admin()               to authenticated;
grant  execute on function public.can_access_ticket(uuid)  to authenticated;
grant  execute on function public.can_write_ticket(uuid)   to authenticated;

-- ---------- Trigger ----------
-- Profil dibuat otomatis untuk setiap akun baru. Peran SELALU 'user'; admin pertama dibuat manual.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, nullif(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''));
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Akun yang sudah ada sebelum migration ini dijalankan.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Mencegah sistem tanpa admin sama sekali.
create function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if old.role = 'admin' and new.role <> 'admin'
     and (select count(*) from public.profiles where role = 'admin') <= 1 then
    raise exception 'Tidak bisa menurunkan admin terakhir. Jadikan pengguna lain admin terlebih dahulu.'
      using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;

create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

create function public.set_updated_at() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger tickets_set_updated_at
  before update on public.tickets
  for each row execute function public.set_updated_at();

-- Penerima tugas harus admin.
create function public.validate_ticket_assignee() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.assigned_to is not null and not exists (
    select 1 from public.profiles p where p.id = new.assigned_to and p.role = 'admin'
  ) then
    raise exception 'Tiket hanya dapat ditugaskan kepada admin.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function public.validate_ticket_assignee() from public, anon, authenticated;
create trigger tickets_validate_assignee
  before insert or update of assigned_to on public.tickets
  for each row execute function public.validate_ticket_assignee();

-- Catat pembuatan tiket, perubahan status, dan penugasan.
create function public.log_ticket_events() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_from  text;
  v_to    text;
begin
  if tg_op = 'INSERT' then
    insert into public.ticket_events (ticket_id, actor_id, kind, to_value)
    values (new.id, v_actor, 'dibuat', new.status::text);
    return new;
  end if;

  if new.status is distinct from old.status then
    insert into public.ticket_events (ticket_id, actor_id, kind, from_value, to_value)
    values (new.id, v_actor, 'status', old.status::text, new.status::text);
  end if;

  if new.assigned_to is distinct from old.assigned_to then
    select coalesce(nullif(p.full_name, ''), p.email) into v_from from public.profiles p where p.id = old.assigned_to;
    select coalesce(nullif(p.full_name, ''), p.email) into v_to   from public.profiles p where p.id = new.assigned_to;
    insert into public.ticket_events (ticket_id, actor_id, kind, from_value, to_value)
    values (new.id, v_actor, 'penugasan', v_from, v_to);
  end if;
  return new;
end;
$$;
revoke execute on function public.log_ticket_events() from public, anon, authenticated;
create trigger tickets_log_events
  after insert or update on public.tickets
  for each row execute function public.log_ticket_events();

-- Balasan baru menggeser "diperbarui" pada tiket.
create function public.touch_ticket_on_comment() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  update public.tickets set updated_at = now() where id = new.ticket_id;
  return new;
end;
$$;
revoke execute on function public.touch_ticket_on_comment() from public, anon, authenticated;
create trigger ticket_comments_touch_ticket
  after insert on public.ticket_comments
  for each row execute function public.touch_ticket_on_comment();

-- ---------- Hak akses tingkat tabel/kolom (lapisan pertama, sebelum RLS) ----------
revoke all on public.profiles, public.categories, public.tickets, public.ticket_comments,
              public.ticket_events, public.ticket_attachments from anon, authenticated;

grant select                         on public.profiles           to authenticated;
grant update (role)                  on public.profiles           to authenticated;
grant select, insert (name), update (name, is_active)
                                     on public.categories         to authenticated;
-- Pembuat tiket hanya boleh mengisi kolom ini; status/penugasan tidak bisa diisi saat INSERT.
grant select, insert (title, description, category_id, priority, created_by)
                                     on public.tickets            to authenticated;
grant update (status, assigned_to)   on public.tickets            to authenticated;
grant select, insert (ticket_id, author_id, body)
                                     on public.ticket_comments    to authenticated;
grant select                         on public.ticket_events      to authenticated;
grant select, insert (ticket_id, uploader_id, storage_path, file_name, mime_type, size_bytes)
                                     on public.ticket_attachments to authenticated;
grant usage on sequence public.ticket_number_seq to authenticated;

-- ---------- RLS ----------
alter table public.profiles           enable row level security;
alter table public.categories         enable row level security;
alter table public.tickets            enable row level security;
alter table public.ticket_comments    enable row level security;
alter table public.ticket_events      enable row level security;
alter table public.ticket_attachments enable row level security;

-- profiles: lihat diri sendiri dan para admin (teknisi); admin melihat semua. Hanya admin yang mengubah peran.
create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or role = 'admin' or (select public.is_admin()));
create policy profiles_update_admin on public.profiles for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- categories: semua pengguna masuk boleh membaca; hanya admin yang mengelola.
create policy categories_select on public.categories for select to authenticated using (true);
create policy categories_insert_admin on public.categories for insert to authenticated
  with check ((select public.is_admin()));
create policy categories_update_admin on public.categories for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- tickets
create policy tickets_select on public.tickets for select to authenticated
  using (created_by = (select auth.uid()) or (select public.is_admin()));
create policy tickets_insert_own on public.tickets for insert to authenticated
  with check (
    created_by = (select auth.uid())
    and exists (select 1 from public.categories c where c.id = category_id and c.is_active)
  );
create policy tickets_update_admin on public.tickets for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ticket_comments
create policy comments_select on public.ticket_comments for select to authenticated
  using (public.can_access_ticket(ticket_id));
create policy comments_insert on public.ticket_comments for insert to authenticated
  with check (author_id = (select auth.uid()) and public.can_write_ticket(ticket_id));

-- ticket_events (read-only untuk klien)
create policy events_select on public.ticket_events for select to authenticated
  using (public.can_access_ticket(ticket_id));

-- ticket_attachments
create policy attachments_select on public.ticket_attachments for select to authenticated
  using (public.can_access_ticket(ticket_id));
create policy attachments_insert on public.ticket_attachments for insert to authenticated
  with check (uploader_id = (select auth.uid()) and public.can_write_ticket(ticket_id));

-- ---------- Data awal: kategori ----------
insert into public.categories (name) values
  ('Jaringan & internet'),
  ('Perangkat keras'),
  ('Perangkat lunak'),
  ('Akun & akses'),
  ('Email'),
  ('Printer & periferal'),
  ('Lainnya')
on conflict do nothing;
