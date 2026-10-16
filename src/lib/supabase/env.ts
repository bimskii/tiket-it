export function getSupabaseEnv() {
  // Harus diakses secara literal agar Next.js bisa meng-inline nilai NEXT_PUBLIC_ di browser.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY belum diisi. Lihat .env.example.",
    );
  }
  return { url, key };
}
