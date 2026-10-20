"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function ProfileBanner() {
  const pathname = usePathname();
  if (pathname === "/profil") return null;
  return (
    <div role="status" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-accent bg-accent-soft px-4 py-3 text-sm">
      <span>Profil Anda belum lengkap. Lengkapi nama, nomor HP, dan divisi agar tim IT dapat menghubungi Anda.</span>
      <Link href="/profil" className="btn btn-primary">Lengkapi profil</Link>
    </div>
  );
}
