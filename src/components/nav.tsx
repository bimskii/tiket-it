"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const userLinks = [{ href: "/tiket", label: "Tiket saya" }];
const adminLinks = [
  { href: "/antrean", label: "Antrean" },
  { href: "/tiket", label: "Tiket saya" },
  { href: "/kategori", label: "Kategori" },
  { href: "/pengguna", label: "Pengguna" },
];

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const links = isAdmin ? adminLinks : userLinks;
  return (
    <nav aria-label="Menu utama" className="flex flex-wrap items-center gap-1">
      {links.map((l) => {
        const active = pathname === l.href || pathname.startsWith(l.href + "/");
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-md px-3 py-1.5 text-sm ${
              active ? "bg-accent font-medium text-on-accent" : "text-ink hover:bg-accent-soft"
            }`}
          >
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
