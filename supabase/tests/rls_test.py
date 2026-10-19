import pgserver, subprocess, re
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

# ---------- 0003: balasan baru ----------
def unread(user): 
    r = q("select ticket_id, is_own from public.my_unread_tickets()", user)
    return r
q(f"update public.tickets set status='diproses' where id='{tid}'", ADM)
# komentar A (pemilik) & ADM sudah ada dari tes sebelumnya, A belum pernah 'membaca'
check("pemilik melihat balasan admin sebagai belum dibaca", "(1 row)" in unread(A) and " t" in unread(A), unread(A))
check("admin melihat komentar karyawan sebagai belum dibaca (bukan miliknya)", "(1 row)" in unread(ADM) and " f" in unread(ADM), unread(ADM))
check("karyawan lain tidak melihat tiket orang di daftar belum dibaca", "(0 rows)" in unread(B), unread(B))
r = q(f"select public.mark_ticket_read('{tid}')", A)
check("pemilik menandai tiket dibaca", "ERROR" not in r.upper().replace("ERRORS",""), r)
check("setelah dibaca, penanda pemilik hilang", "(0 rows)" in unread(A), unread(A))
check("penanda admin tidak ikut hilang (per pengguna)", "(1 row)" in unread(ADM), unread(ADM))
q(f"select pg_sleep(0.05)")
q(f"insert into public.ticket_comments(ticket_id,author_id,body) values ('{tid}','{ADM}','Balasan lanjutan dari admin')", ADM)
check("balasan baru memunculkan penanda lagi", "(1 row)" in unread(A), unread(A))
q(f"insert into public.ticket_comments(ticket_id,author_id,body) values ('{tid}','{A}','Komentar saya sendiri')", A)
q(f"select public.mark_ticket_read('{tid}')", A)
q(f"insert into public.ticket_comments(ticket_id,author_id,body) values ('{tid}','{A}','Komentar sendiri lagi')", A)
check("komentar sendiri tidak memunculkan penanda bagi diri sendiri", "(0 rows)" in unread(A), unread(A))
r = q(f"select public.mark_ticket_read('{tid}')", B)
check("karyawan lain tidak bisa menandai tiket orang (RLS)", "row-level security" in r.lower(), r)
check("pengguna tidak bisa membaca baris baca milik orang lain", "(0 rows)" in q("select * from public.ticket_reads", B), "")
r = q(f"update public.ticket_reads set user_id='{B}' where user_id='{A}'", A)
check("tidak bisa memindahkan baris baca ke pengguna lain", "permission denied" in r.lower(), r)
r = q("select * from public.my_unread_tickets()")

# ---------- 0004: request perangkat ----------
rc = q("select id from public.request_categories where name='Maintenance perangkat'").split("\n")[2].strip()
rinact = q("insert into public.request_categories(name,is_active) values ('Kategori request nonaktif',false) returning id").split("\n")[2].strip()
r = q(f"insert into public.requests(requester_name,division,category_id,description,created_by) values ('Budi Santoso','Produksi','{rc}','Mouse rusak, klik kiri tidak berfungsi','{A}') returning request_number,status", A)
check("karyawan bisa membuat request (nomor otomatis, status belum)", "REQ-000001" in r and "belum" in r, r)
rid = q("select id from public.requests limit 1").split("\n")[2].strip()
r = q(f"insert into public.requests(requester_name,division,category_id,description,created_by,status) values ('Curang','Produksi','{rc}','Mencoba langsung selesai ya','{A}','selesai')", A)
check("INSERT request dengan kolom status ditolak", "permission denied" in r.lower(), r)
r = q(f"insert into public.requests(requester_name,division,category_id,description,created_by) values ('Atas Nama B','IT','{rc}','Memalsukan pembuat request','{B}')", A)
check("INSERT request atas nama orang lain ditolak", "row-level security" in r.lower(), r)
r = q(f"insert into public.requests(requester_name,division,category_id,description,created_by) values ('Budi','IT','{rinact}','Kategori request nonaktif dipakai','{A}')", A)
check("kategori request nonaktif ditolak", "row-level security" in r.lower(), r)
check("karyawan B tidak melihat request A", "(0 rows)" in q("select id from public.requests", B))
check("admin melihat semua request", "(1 row)" in q("select id from public.requests", ADM))
r = q(f"update public.requests set status='selesai' where id='{rid}' returning id", A)
check("karyawan tidak bisa menyelesaikan request sendiri", "(0 rows)" in r, r)
r = q(f"update public.requests set description='diubah' where id='{rid}'", A)
check("karyawan tidak bisa mengubah kolom request lain", "permission denied" in r.lower(), r)
r = q(f"update public.requests set status='selesai' where id='{rid}' returning completed_at is not null as ada_waktu", ADM)
check("admin menandai selesai -> completed_at terisi trigger", "(1 row)" in r and " t" in r, r)
r = q(f"update public.requests set status='belum' where id='{rid}' returning completed_at is null as kosong", ADM)
check("admin mengembalikan ke belum -> completed_at dikosongkan", "(1 row)" in r and " t" in r, r)
r = q("insert into public.request_categories(name) values ('Curang')", A)
check("karyawan tidak bisa menambah kategori request", "row-level security" in r.lower(), r)
r = q("insert into public.request_categories(name) values ('Monitor')", ADM)
check("admin bisa menambah kategori request", "INSERT 0 1" in r, r)
r = q("insert into public.request_categories(name) values ('monitor')", ADM)
check("nama kategori request unik tanpa peduli huruf besar", "duplicate key" in r.lower(), r)
ph = "cccccccc-cccc-cccc-cccc-cccccccccccc"
r = q(f"insert into storage.objects(bucket_id,name) values ('request-attachments','{rid}/{ph}.jpg')", A)
check("pemilik bisa unggah foto ke request-nya", "INSERT 0 1" in r, r)
r = q(f"insert into storage.objects(bucket_id,name) values ('request-attachments','{rid}/dddddddd-dddd-dddd-dddd-dddddddddddd.jpg')", B)
check("karyawan lain tidak bisa unggah ke request orang", "row-level security" in r.lower(), r)
r = q(f"insert into storage.objects(bucket_id,name) values ('request-attachments','{rid}/{ph}.pdf')", A)
check("PDF ditolak di bucket foto request", "row-level security" in r.lower(), r)
check("pemilik bisa baca foto", "(1 row)" in q("select name from storage.objects where bucket_id='request-attachments'", A))
check("karyawan lain tidak bisa baca foto", "(0 rows)" in q("select name from storage.objects where bucket_id='request-attachments'", B))
r = q(f"insert into public.request_attachments(request_id,uploader_id,storage_path,file_name,mime_type,size_bytes) values ('{rid}','{A}','{rid}/{ph}.jpg','mouse.jpg','image/jpeg',200000)", A)
check("metadata foto request tercatat", "INSERT 0 1" in r, r)
r = q(f"insert into public.request_attachments(request_id,uploader_id,storage_path,file_name,mime_type,size_bytes) values ('{rid}','{A}','{rid}/x.jpg','x.pdf','application/pdf',1000)", A)
check("metadata non-gambar ditolak constraint", "check constraint" in r.lower(), r)
q(f"update public.requests set status='selesai' where id='{rid}'", ADM)
r = q(f"insert into storage.objects(bucket_id,name) values ('request-attachments','{rid}/eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee.jpg')", A)
check("pemilik tidak bisa menambah foto setelah request selesai", "row-level security" in r.lower(), r)
r = q(f"insert into storage.objects(bucket_id,name) values ('request-attachments','{rid}/ffffffff-ffff-ffff-ffff-ffffffffffff.jpg')", ADM)
check("admin tetap bisa menambah foto", "INSERT 0 1" in r, r)

# ---------- 0005: catatan admin ----------
r = q(f"update public.requests set admin_note='Saya ubah sendiri' where id='{rid}' returning id", A)
check("karyawan tidak bisa mengisi catatan admin", "(0 rows)" in r, r)
r = q(f"update public.requests set admin_note_at=now() where id='{rid}'", A)
check("karyawan tidak bisa memalsukan admin_note_at", "permission denied" in r.lower(), r)
r = q(f"update public.requests set admin_note_at=now() where id='{rid}'", ADM)
check("admin pun tidak bisa mengisi admin_note_at langsung (hanya trigger)", "permission denied" in r.lower(), r)
r = q(f"update public.requests set admin_note='Menunggu stok mouse baru, estimasi 3 hari kerja' where id='{rid}' returning admin_note_by='{ADM}' as oleh_admin, admin_note_at is not null as ada_waktu", ADM)
check("admin menyimpan catatan -> penulis & waktu diisi trigger", "(1 row)" in r and re.search(r"t\s*\|\s*t", r) is not None, r)
check("pemilik dapat membaca catatan admin", "estimasi 3 hari" in q(f"select admin_note from public.requests where id='{rid}'", A))
check("karyawan lain tidak melihat request/catatan itu", "(0 rows)" in q(f"select admin_note from public.requests where id='{rid}'", B))
r = q(f"update public.requests set admin_note=repeat('x',2001) where id='{rid}'", ADM)
check("catatan > 2000 karakter ditolak", "check constraint" in r.lower(), r)
r = q(f"update public.requests set admin_note='   ' where id='{rid}'", ADM)
check("catatan hanya spasi ditolak", "check constraint" in r.lower(), r)
r = q(f"update public.requests set admin_note=null where id='{rid}' returning admin_note_at is null as kosong, admin_note_by is null as kosong2", ADM)
check("mengosongkan catatan -> waktu & penulis ikut kosong", "(1 row)" in r and re.search(r"t\s*\|\s*t", r) is not None, r)
print(f"\n{sum(results)}/{len(results)} lulus")
