# Uji RLS lokal (opsional)

Menjalankan semua migration di Postgres embedded dengan stub skema `auth`/`storage`, lalu 117 skenario
(isolasi antar karyawan, eskalasi peran, kolom terkunci, trigger, kebijakan storage, penanda balasan baru, request perangkat, catatan admin, alur terima/tolak, profil, serah terima).

    pip install pgserver
    mkdir -p /tmp/pgtest && cp stub_supabase.sql /tmp/pgtest/stub.sql
    cp apply_migrations.py rls_test.py /tmp/pgtest/ && cd /tmp/pgtest
    # sesuaikan path migration di apply_migrations.py jika repo Anda di lokasi lain
    python3 apply_migrations.py && python3 rls_test.py

Ini stub, bukan Supabase asli: tetap lakukan uji manual dengan akun nyata (lihat README utama).

Catatan: tes ini tidak idempoten. Jalankan selalu pada database baru (`rm -rf /tmp/pgtest/data` lalu `apply_migrations.py`).
