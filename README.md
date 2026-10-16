# Tiket IT

Aplikasi tiket bantuan IT internal. Next.js 16 (App Router) + TypeScript + Tailwind v4 + Supabase (Postgres, Auth, Storage) + Vercel.
Peran: **Karyawan** (`user`) dan **Admin/teknisi** (`admin`, satu peran).

## Menjalankan lokal
1. `npm install`
2. `cp .env.example .env.local`, isi dua nilai dari Supabase (lihat bawah).
3. Siapkan Supabase (bagian berikut), lalu `npm run dev` dan buka http://localhost:3000.

## Menyiapkan Supabase
1. Buat project di supabase.com.
2. **Project Settings > API Keys**: salin *Project URL* dan *Publishable key* (`sb_publishable_...`) ke `.env.local`. Service-role/secret key **tidak dipakai** aplikasi ini.
3. **SQL Editor**: jalankan isi `supabase/migrations/0001_init.sql`, lalu `0002_storage.sql` (atau `supabase db push` jika memakai CLI).
4. **Authentication > Sign In / Providers**: matikan *Allow new users to sign up*. Wajib: tanpa ini siapa pun yang tahu URL project dapat mendaftar lewat API.
5. **Authentication > Users > Add user**: buat akun karyawan/admin (centang *Auto Confirm User*). Profil dibuat otomatis dengan peran `user`.
6. **Admin pertama**: buka `supabase/snippets/buat_admin_pertama.sql`, ganti email, jalankan manual di SQL Editor. Setelah itu admin mengatur peran lain dari menu **Pengguna**.

## Deploy ke Vercel
1. Push repo ke GitHub, lalu *Add New Project* di Vercel dan impor repo (framework terdeteksi otomatis).
2. Environment Variables: `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (nilai sama dengan `.env.local`).
3. Deploy. Di Supabase **Authentication > URL Configuration**, set Site URL ke domain Vercel Anda.

## Struktur penting
- `supabase/migrations/` skema, indeks, trigger, RLS, bucket + kebijakan storage
- `src/proxy.ts` + `src/lib/supabase/` penyegaran sesi (Next 16 `proxy`, `getClaims()`)
- `src/lib/auth.ts` pengguna saat ini, `requireUser`/`requireAdmin`
- `src/app/(app)/tiket|antrean|kategori|pengguna` halaman dan server actions
- `src/lib/validation.ts` skema zod untuk semua input

## Model keamanan
- RLS aktif di semua tabel; hak akses kolom dibatasi (karyawan tidak bisa mengisi status/penugasan, tidak bisa mengubah peran).
- Pemeriksaan peran juga dilakukan di setiap halaman admin dan server action; UI bukan kontrol akses.
- Lampiran: bucket privat, maks 5 MB, hanya PNG/JPG/WEBP/PDF/TXT, path dipaksa `<ticket_id>/<uuid>.<ext>`, unduhan lewat signed URL 10 menit.

## Keterbatasan MVP
- Karyawan tidak bisa mengedit atau menutup tiketnya sendiri; hanya admin yang mengubah status.
- Kategori dinonaktifkan, tidak dihapus. Pengguna tidak bisa dihapus dari aplikasi (tiketnya tertaut).
- Lampiran tidak bisa dihapus dari aplikasi; batas jumlah file berlaku per unggahan, bukan per tiket.
- Daftar dibatasi 100 baris tanpa paginasi; belum ada pencarian dan notifikasi email.
