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

// Request perangkat (penggantian hardware/peripheral, maintenance)
export const REQUEST_STATUSES = ["menunggu", "diterima", "ditolak", "selesai"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];
export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  menunggu: "Menunggu keputusan",
  diterima: "Diterima",
  ditolak: "Ditolak",
  selesai: "Selesai",
};
export const REQUEST_BUCKET = "request-attachments";
export const REQUEST_PHOTO_MAX_FILES = 5;
export const REQUEST_PHOTO_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
export const REQUEST_PHOTO_ACCEPT = Object.keys(REQUEST_PHOTO_TYPES).join(",");

// Form serah terima perangkat IT
export const HANDOVER_CONDITIONS = ["baru", "bekas"] as const;
export type HandoverCondition = (typeof HANDOVER_CONDITIONS)[number];
export const HANDOVER_CONDITION_LABEL: Record<HandoverCondition, string> = { baru: "Baru", bekas: "Bekas" };

export const HANDOVER_ACCESSORIES = ["adaptor", "mouse", "tas"] as const;
export type HandoverAccessory = (typeof HANDOVER_ACCESSORIES)[number];
export const HANDOVER_ACCESSORY_LABEL: Record<HandoverAccessory, string> = {
  adaptor: "Adaptor / Charger",
  mouse: "Mouse",
  tas: "Tas",
};

export const HANDOVER_PURPOSES = ["penggantian", "peminjaman", "lainnya"] as const;
export type HandoverPurpose = (typeof HANDOVER_PURPOSES)[number];
export const HANDOVER_PURPOSE_LABEL: Record<HandoverPurpose, string> = {
  penggantian: "Penggantian perangkat",
  peminjaman: "Peminjaman",
  lainnya: "Lainnya",
};
