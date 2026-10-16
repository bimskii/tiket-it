-- =============================================================================
-- 0003_unread.sql  -  Penanda "balasan baru" per pengguna
-- Tiket dianggap punya balasan baru bagi seorang pengguna jika ada komentar dari
-- ORANG LAIN yang dibuat setelah pengguna itu terakhir membuka tiketnya.
-- =============================================================================

create table public.ticket_reads (
  ticket_id    uuid not null references public.tickets (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (ticket_id, user_id)
);
create index ticket_reads_user_idx on public.ticket_reads (user_id);

revoke all on public.ticket_reads from anon, authenticated;
grant select, insert (ticket_id, user_id, last_read_at), update (last_read_at)
  on public.ticket_reads to authenticated;

alter table public.ticket_reads enable row level security;

create policy reads_select on public.ticket_reads for select to authenticated
  using (user_id = (select auth.uid()));
create policy reads_insert on public.ticket_reads for insert to authenticated
  with check (user_id = (select auth.uid()) and public.can_access_ticket(ticket_id));
create policy reads_update on public.ticket_reads for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Tiket yang sudah ada saat migration ini dijalankan dianggap sudah dibaca,
-- agar tidak muncul banjir notifikasi untuk percakapan lama.
insert into public.ticket_reads (ticket_id, user_id)
select t.id, t.created_by from public.tickets t
union
select t.id, p.id from public.tickets t cross join public.profiles p where p.role = 'admin'
on conflict do nothing;

-- Menandai tiket sudah dibaca (waktu memakai jam database agar tidak terpengaruh selisih jam server).
-- SECURITY INVOKER: RLS tetap berlaku, jadi tidak bisa menandai tiket orang lain.
create function public.mark_ticket_read(p_ticket uuid) returns void
language sql security invoker set search_path = ''
as $$
  insert into public.ticket_reads (ticket_id, user_id, last_read_at)
  values (p_ticket, (select auth.uid()), now())
  on conflict (ticket_id, user_id) do update set last_read_at = excluded.last_read_at;
$$;

-- Daftar tiket dengan balasan baru bagi pengguna saat ini. is_own = tiket buatan sendiri.
-- SECURITY INVOKER: hanya tiket/komentar yang boleh dilihat pengguna yang ikut dihitung.
create function public.my_unread_tickets() returns table (ticket_id uuid, is_own boolean)
language sql stable security invoker set search_path = ''
as $$
  select t.id, (t.created_by = (select auth.uid()))
  from public.tickets t
  where exists (
    select 1 from public.ticket_comments c
    where c.ticket_id = t.id
      and c.author_id <> (select auth.uid())
      and c.created_at > coalesce(
        (select r.last_read_at from public.ticket_reads r
          where r.ticket_id = t.id and r.user_id = (select auth.uid())),
        '-infinity'::timestamptz)
  );
$$;

revoke execute on function public.mark_ticket_read(uuid) from public, anon;
revoke execute on function public.my_unread_tickets()    from public, anon;
grant  execute on function public.mark_ticket_read(uuid) to authenticated;
grant  execute on function public.my_unread_tickets()    to authenticated;
