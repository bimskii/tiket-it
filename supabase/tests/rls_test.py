import pgserver, subprocess
srv = pgserver.get_server("/tmp/pgtest/data", cleanup_mode=None)
A="11111111-1111-1111-1111-111111111111"; B="22222222-2222-2222-2222-222222222222"; ADM="33333333-3333-3333-3333-333333333333"
results=[]
import os, tempfile
def q(sql, user=None):
    tmp = tempfile.TemporaryFile(mode="w+b"); old = os.dup(2); os.dup2(tmp.fileno(), 2)
    try:
        out = q_inner(sql, user)
    finally:
        os.dup2(old, 2); os.close(old)
    tmp.seek(0); err = tmp.read().decode(); tmp.close()
    return out + "\n" + err
def q_inner(sql, user=None):
    pre = f"set role {'authenticated' if user else 'postgres'}; select set_config('request.jwt.claim.sub','{user or ''}',false) \\g /dev/null\n" if user else ""
    try:
        out = srv.psql(pre + sql + ";")
        return str(out)
    except Exception as e:
        return "ERR " + str(e)
def check(name, cond, detail=""):
    results.append(cond); print(("PASS " if cond else "FAIL ")+name, "" if cond else f"\n   -> {detail[:300]}")

q(f"insert into auth.users(id,email) values ('{A}','a@x.id'),('{B}','b@x.id'),('{ADM}','adm@x.id')")
check("profil dibuat otomatis dg role user", "user" in q(f"select role from public.profiles where id='{A}'"))
q(f"update public.profiles set role='admin' where id='{ADM}'")
cat = q("select id from public.categories where name='Email'").split("\n")[2].strip()
inact = q("insert into public.categories(name,is_active) values ('Nonaktif',false) returning id").split("\n")[2].strip()

# 1 insert tiket sendiri
r = q(f"insert into public.tickets(title,description,category_id,priority,created_by) values ('Laptop mati total','Tidak bisa menyala sejak pagi','{cat}','tinggi','{A}') returning ticket_number,status", A)
check("karyawan bisa membuat tiket (nomor otomatis, status baru)", "TKT-000001" in r and "baru" in r, r)
tid = q("select id from public.tickets limit 1").split("\n")[2].strip()
check("event 'dibuat' tercatat oleh trigger", "dibuat" in q(f"select kind from public.ticket_events where ticket_id='{tid}'"))

# 2 coba set status saat insert
r = q(f"insert into public.tickets(title,description,category_id,created_by,status) values ('Coba curang status','Mencoba set status selesai','{cat}','{A}','selesai')", A)
check("INSERT dengan kolom status ditolak (column privilege)", "permission denied" in r.lower(), r)
# 3 insert atas nama orang lain
r = q(f"insert into public.tickets(title,description,category_id,created_by) values ('Atas nama B','Mencoba memalsukan pembuat','{cat}','{B}')", A)
check("INSERT dengan created_by orang lain ditolak RLS", "row-level security" in r.lower(), r)
# 4 kategori nonaktif
r = q(f"insert into public.tickets(title,description,category_id,created_by) values ('Kategori nonaktif','Mencoba kategori nonaktif','{inact}','{A}')", A)
check("INSERT dengan kategori nonaktif ditolak", "row-level security" in r.lower(), r)
# 5 isolasi baca
check("karyawan B tidak melihat tiket A", "(0 rows)" in q("select id from public.tickets", B))
check("karyawan A melihat tiketnya", "(1 row)" in q("select id from public.tickets", A))
check("admin melihat semua tiket", "(1 row)" in q("select id from public.tickets", ADM))
check("anon tidak punya akses tabel", "permission denied" in q("set role anon; select * from public.tickets").lower())
# 6 karyawan tidak bisa update tiket (RLS -> 0 baris)
r = q(f"update public.tickets set status='selesai' where id='{tid}' returning id", A)
check("karyawan tidak bisa ubah status tiket sendiri", "(0 rows)" in r, r)
r = q(f"update public.tickets set title='x' where id='{tid}'", A)
check("karyawan tidak bisa ubah kolom lain (title)", "permission denied" in r.lower(), r)
# 7 eskalasi peran
r = q(f"update public.profiles set role='admin' where id='{A}' returning id", A)
check("karyawan tidak bisa menaikkan perannya sendiri", "(0 rows)" in r, r)
# 8 admin ubah status + assign
r = q(f"update public.tickets set status='diproses', assigned_to='{ADM}' where id='{tid}' returning status", ADM)
check("admin bisa ubah status & ambil tiket", "diproses" in r, r)
ev = q(f"select kind,from_value,to_value from public.ticket_events where ticket_id='{tid}' order by created_at,kind")
check("riwayat status & penugasan tercatat", "status" in ev and "penugasan" in ev, ev)
r = q(f"update public.tickets set assigned_to='{B}' where id='{tid}'", ADM)
check("penugasan ke non-admin ditolak trigger", "hanya dapat ditugaskan kepada admin" in r.lower(), r)
# 9 komentar
r = q(f"insert into public.ticket_comments(ticket_id,author_id,body) values ('{tid}','{A}','Masih mati, mohon dicek')", A)
check("pemilik bisa membalas", "INSERT 0 1" in r, r)
r = q(f"insert into public.ticket_comments(ticket_id,author_id,body) values ('{tid}','{B}','Saya ikut komentar')", B)
check("karyawan lain tidak bisa membalas tiket orang", "row-level security" in r.lower(), r)
r = q(f"insert into public.ticket_comments(ticket_id,author_id,body) values ('{tid}','{A}','Palsu atas nama admin')".replace(f"'{A}','Palsu", f"'{ADM}','Palsu"), A)
check("tidak bisa membalas atas nama orang lain", "row-level security" in r.lower(), r)
r = q(f"insert into public.ticket_comments(ticket_id,author_id,body) values ('{tid}','{ADM}','Sudah kami cek')", ADM)
check("admin bisa membalas", "INSERT 0 1" in r, r)
check("B tidak melihat komentar", "(0 rows)" in q("select id from public.ticket_comments", B))
q(f"update public.tickets set status='ditutup' where id='{tid}'", ADM)
r = q(f"insert into public.ticket_comments(ticket_id,author_id,body) values ('{tid}','{A}','Balas setelah ditutup')", A)
check("pemilik tidak bisa membalas tiket Ditutup", "row-level security" in r.lower(), r)
# 10 profiles visibility
check("karyawan hanya lihat diri sendiri + admin (2 baris)", "(2 rows)" in q("select id from public.profiles", A))
# 11 admin terakhir
r = q(f"update public.profiles set role='user' where id='{ADM}'", ADM)
check("admin terakhir tidak bisa diturunkan", "admin terakhir" in r.lower(), r)
# 12 storage
uid="aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa"
q(f"update public.tickets set status='diproses' where id='{tid}'", ADM)
path=f"{tid}/{uid}.png"
r = q(f"insert into storage.objects(bucket_id,name) values ('ticket-attachments','{path}')", A)
check("pemilik bisa unggah ke folder tiketnya", "INSERT 0 1" in r, r)
r = q(f"insert into storage.objects(bucket_id,name) values ('ticket-attachments','{tid}/{'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'}.png')", B)
check("karyawan lain tidak bisa unggah ke tiket orang", "row-level security" in r.lower(), r)
r = q(f"insert into storage.objects(bucket_id,name) values ('ticket-attachments','../evil.png')", A)
check("path tidak sesuai pola ditolak", "row-level security" in r.lower(), r)
r = q(f"insert into storage.objects(bucket_id,name) values ('ticket-attachments','{tid}/{uid}.exe')", A)
check("ekstensi di luar allowlist ditolak", "row-level security" in r.lower(), r)
check("pemilik bisa baca objeknya", "(1 row)" in q("select name from storage.objects", A))
check("karyawan lain tidak bisa baca objek", "(0 rows)" in q("select name from storage.objects", B))
r = q(f"insert into public.ticket_attachments(ticket_id,uploader_id,storage_path,file_name,mime_type,size_bytes) values ('{tid}','{A}','{path}','foto.png','image/png',1000)", A)
check("metadata lampiran bisa dicatat pemilik", "INSERT 0 1" in r, r)
r = q(f"insert into public.ticket_attachments(ticket_id,uploader_id,storage_path,file_name,mime_type,size_bytes) values ('{tid}','{A}','{tid}/x.png','besar.png','image/png',9999999)", A)
check("ukuran > 5 MB ditolak constraint", "check constraint" in r.lower() or "violates" in r.lower(), r)
print(f"\n{sum(results)}/{len(results)} lulus")
