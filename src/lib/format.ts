import type { PersonRef } from "./types";

const dateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

export function personName(p: PersonRef | undefined): string {
  if (!p) return "Pengguna terhapus";
  return p.full_name?.trim() || p.email;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const dateOnly = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" });

/** Untuk kolom bertipe date (YYYY-MM-DD): diformat tanpa pergeseran zona waktu. */
export function formatDate(d: string): string {
  return dateOnly.format(new Date(`${d}T00:00:00Z`));
}

/** Tanggal hari ini (YYYY-MM-DD) menurut zona waktu Jakarta. */
export function todayJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}
