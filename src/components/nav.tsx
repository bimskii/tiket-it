"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { UNREAD_EVENT } from "@/components/unread-sync";
import { createClient } from "@/lib/supabase/client";

type Counts = { own: number; other: number };

const userLinks = [
  { href: "/tiket", label: "Tiket saya", badge: "own" as const },
  { href: "/request", label: "Request", badge: null },
];
const adminLinks = [
  { href: "/dashboard", label: "Dashboard", badge: "other" as const },
  { href: "/tiket", label: "Tiket saya", badge: "own" as const },
  { href: "/serah-terima", label: "Serah terima", badge: null },
  { href: "/pengaturan", label: "Pengaturan", badge: null },
];

export function Nav({ isAdmin, unread }: { isAdmin: boolean; unread: Counts }) {
  const pathname = usePathname();
  const [counts, setCounts] = useState<Counts>(unread);

  // Sinkron dengan data server (mis. setelah tombol "Muat ulang").
  useEffect(() => setCounts({ own: unread.own, other: unread.other }), [unread.own, unread.other]);

  // Layout tidak dirender ulang saat pindah halaman, jadi hitungan disegarkan di browser
  // setiap pindah halaman dan setiap tab kembali dibuka. Akses tetap dibatasi RLS.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      const { data, error } = await createClient().rpc("my_unread_tickets");
      if (cancelled || error || !data) return;
      const rows = data as { is_own: boolean }[];
      setCounts({ own: rows.filter((r) => r.is_own).length, other: rows.filter((r) => !r.is_own).length });
    }
    load();
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(UNREAD_EVENT, load);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(UNREAD_EVENT, load);
    };
  }, [pathname]);

  const links = isAdmin ? adminLinks : userLinks;
  return (
    <nav aria-label="Menu utama" className="flex flex-wrap items-center gap-1">
      {links.map((l) => {
        const active = pathname === l.href || pathname.startsWith(l.href + "/");
        const n = l.badge ? counts[l.badge] : 0;
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${
              active ? "bg-accent font-medium text-on-accent" : "text-ink hover:bg-accent-soft"
            }`}
          >
            {l.label}
            {n > 0 && (
              <span className="min-w-5 rounded-full bg-ink px-1.5 text-center text-xs leading-5 font-medium text-white">
                {n > 99 ? "99+" : n}
                <span className="sr-only"> tiket dengan balasan baru</span>
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
