import type { Profile } from "@/lib/types";

/** Profil dianggap lengkap: karyawan (nama, no. HP, divisi); admin (nama, no. telepon; divisi otomatis IT). */
export function isProfileComplete(p: Profile): boolean {
  const base = Boolean(p.full_name?.trim()) && Boolean(p.phone);
  return p.role === "admin" ? base : base && Boolean(p.division?.trim());
}
