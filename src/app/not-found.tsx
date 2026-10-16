import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="text-lg font-semibold">Halaman tidak ditemukan</h1>
      <p className="mt-2 text-sm text-muted">
        Tiket atau halaman yang Anda cari tidak ada, atau Anda tidak memiliki akses ke sana.
      </p>
      <Link href="/" className="btn btn-primary mt-4">Kembali ke beranda</Link>
    </main>
  );
}
