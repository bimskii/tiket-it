export const STATUSES = ["baru", "diproses", "menunggu", "selesai", "ditutup"] as const;
export type TicketStatus = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<TicketStatus, string> = {
  baru: "Baru",
  diproses: "Diproses",
  menunggu: "Menunggu",
  selesai: "Selesai",
  ditutup: "Ditutup",
};
export const ACTIVE_STATUSES: TicketStatus[] = ["baru", "diproses", "menunggu"];

export const PRIORITIES = ["rendah", "sedang", "tinggi", "mendesak"] as const;
export type TicketPriority = (typeof PRIORITIES)[number];
export const PRIORITY_LABEL: Record<TicketPriority, string> = {
  rendah: "Rendah",
  sedang: "Sedang",
  tinggi: "Tinggi",
  mendesak: "Mendesak",
};

export const ROLES = ["user", "admin"] as const;
export type UserRole = (typeof ROLES)[number];
export const ROLE_LABEL: Record<UserRole, string> = {
  user: "Karyawan",
  admin: "Admin (teknisi)",
};

// Lampiran. Batas yang sama diterapkan di bucket Supabase (lihat migration 0002).
export const ATTACHMENT_BUCKET = "ticket-attachments";
export const ATTACHMENT_MAX_BYTES = 5 * 1024 * 1024;
export const ATTACHMENT_MAX_FILES = 3;
export const ATTACHMENT_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "text/plain": "txt",
};
export const ATTACHMENT_ACCEPT = Object.keys(ATTACHMENT_TYPES).join(",");
