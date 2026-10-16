-- JANGAN dijalankan otomatis. Jalankan MANUAL di Supabase SQL Editor (berjalan sebagai role postgres)
-- setelah akun yang bersangkutan dibuat di Authentication > Users.
-- Ganti email di bawah dengan email admin pertama.
update public.profiles
set role = 'admin'
where email = 'GANTI_DENGAN_EMAIL_ADMIN';

-- Cek hasilnya (harus ada 1 baris):
select id, email, role from public.profiles where role = 'admin';
