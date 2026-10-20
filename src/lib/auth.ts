import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

/** Pengguna saat ini beserta peran dari tabel profiles (bukan dari klaim JWT yang bisa usang). */
export const getCurrentUser = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, phone, division")
    .eq("id", data.claims.sub)
    .maybeSingle();

  return (profile as Profile | null) ?? null;
});

export async function requireUser(): Promise<Profile> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<Profile> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/tiket");
  return user;
}

/** Untuk server action: mengembalikan null (bukan redirect) agar bisa ditampilkan sebagai pesan error. */
export async function getAdminOrNull(): Promise<Profile | null> {
  const user = await getCurrentUser();
  return user?.role === "admin" ? user : null;
}
