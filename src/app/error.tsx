"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <h1 className="text-lg font-semibold">Terjadi kesalahan</h1>
      <p className="mt-2 text-sm text-muted">
        Halaman tidak dapat dimuat. Coba lagi; jika terus berulang, hubungi tim IT
        {error.digest ? ` dan sertakan kode ${error.digest}` : ""}.
      </p>
      <button type="button" onClick={reset} className="btn btn-primary mt-4">Coba lagi</button>
    </main>
  );
}
