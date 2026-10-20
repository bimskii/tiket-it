"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/pengaturan/kategori-tiket", label: "Kategori tiket" },
  { href: "/pengaturan/kategori-request", label: "Kategori request" },
  { href: "/pengaturan/pengguna", label: "Pengguna" },
];

export function SettingsTabs() {
  const pathname = usePathname();
  return (
    <nav aria-label="Bagian pengaturan" className="flex flex-wrap gap-1 border-b border-line">
      {tabs.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2 text-sm ${
              active ? "border-accent font-medium" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
