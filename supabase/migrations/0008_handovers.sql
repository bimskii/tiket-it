-- =============================================================================
-- 0008_handovers.sql  -  Form Serah Terima Perangkat IT (khusus admin)
-- Form disimpan, bisa diedit, dihapus, dan dicetak ulang. Karyawan tidak punya akses.
-- =============================================================================

create sequence public.handover_number_seq;

create table public.handovers (
  id              uuid primary key default gen_random_uuid(),
  handover_number text not null unique
                  default ('ST-' || lpad(nextval('public.handover_number_seq')::text, 6, '0')),

  -- Data user penerima
  user_name       text not null check (char_length(btrim(user_name)) between 2 and 100),
  user_position   text not null check (char_length(btrim(user_position)) between 2 and 80),
  user_division   text not null check (char_length(btrim(user_division)) between 2 and 80),
  user_phone      text not null check (user_phone ~ '^\+?[0-9]{8,15}$'),
  user_email      text not null check (
                    char_length(user_email) <= 254
                    and user_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),

  -- Detail perangkat
  device_type     text not null check (char_length(btrim(device_type)) between 2 and 60),
  device_brand    text not null check (char_length(btrim(device_brand)) between 1 and 60),
  device_model    text not null check (char_length(btrim(device_model)) between 1 and 80),
  condition       text not null check (condition in ('baru', 'bekas')),
  accessories     text[] not null default '{}' check (accessories <@ array['adaptor', 'mouse', 'tas']),
  ticket_number   text check (ticket_number is null or char_length(btrim(ticket_number)) between 1 and 30),

  -- Tujuan serah terima
  purpose         text not null check (purpose in ('penggantian', 'peminjaman', 'lainnya')),
  purpose_other   text check (purpose_other is null or char_length(btrim(purpose_other)) between 1 and 100),

  handover_date   date not null,
  created_by      uuid not null references public.profiles (id) on delete restrict,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint handovers_other_needs_text check (purpose <> 'lainnya' or purpose_other is not null)
);
create index handovers_date_idx       on public.handovers (handover_date desc, created_at desc);
create index handovers_created_by_idx on public.handovers (created_by);

create trigger handovers_set_updated_at
  before update on public.handovers
  for each row execute function public.set_updated_at();

-- ---------- Hak akses & RLS: hanya admin ----------
revoke all on public.handovers from anon, authenticated;
grant select, delete on public.handovers to authenticated;
grant insert (user_name, user_position, user_division, user_phone, user_email,
              device_type, device_brand, device_model, condition, accessories, ticket_number,
              purpose, purpose_other, handover_date, created_by)
  on public.handovers to authenticated;
grant update (user_name, user_position, user_division, user_phone, user_email,
              device_type, device_brand, device_model, condition, accessories, ticket_number,
              purpose, purpose_other, handover_date)
  on public.handovers to authenticated;
grant usage on sequence public.handover_number_seq to authenticated;

alter table public.handovers enable row level security;

create policy handovers_select_admin on public.handovers for select to authenticated
  using ((select public.is_admin()));
create policy handovers_insert_admin on public.handovers for insert to authenticated
  with check ((select public.is_admin()) and created_by = (select auth.uid()));
create policy handovers_update_admin on public.handovers for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy handovers_delete_admin on public.handovers for delete to authenticated
  using ((select public.is_admin()));
