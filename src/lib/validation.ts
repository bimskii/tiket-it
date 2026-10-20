import { z } from "zod";
import { PRIORITIES, REQUEST_STATUSES, ROLES, STATUSES } from "./constants";

export type FormState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  ticketId?: string;
  requestId?: string;
  requestNumber?: string;
};

export function toFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email("Masukkan alamat email yang valid.")),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(200),
});

export const ticketSchema = z.object({
  title: z.string().trim().min(5, "Judul minimal 5 karakter.").max(150, "Judul maksimal 150 karakter."),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi minimal 10 karakter.")
    .max(5000, "Deskripsi maksimal 5.000 karakter."),
  category_id: z.uuid("Pilih kategori."),
  priority: z.enum(PRIORITIES, "Pilih prioritas."),
});

export const commentSchema = z.object({
  ticket_id: z.uuid(),
  body: z.string().trim().min(1, "Balasan tidak boleh kosong.").max(5000, "Balasan maksimal 5.000 karakter."),
});

export const statusSchema = z.object({
  ticket_id: z.uuid(),
  status: z.enum(STATUSES, "Status tidak valid."),
});

export const assignSchema = z.object({
  ticket_id: z.uuid(),
  assignee: z.union([z.literal("self"), z.literal("none"), z.uuid()]),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nama kategori minimal 2 karakter.").max(60, "Nama kategori maksimal 60 karakter."),
});

export const categoryUpdateSchema = categorySchema.extend({
  id: z.uuid(),
  is_active: z.enum(["true", "false"]),
});

export const roleSchema = z.object({
  user_id: z.uuid(),
  role: z.enum(ROLES, "Peran tidak valid."),
});

export const requestSchema = z.object({
  requester_name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100, "Nama maksimal 100 karakter."),
  division: z.string().trim().min(2, "Divisi minimal 2 karakter.").max(80, "Divisi maksimal 80 karakter."),
  category_id: z.uuid("Pilih kategori permintaan."),
  description: z
    .string()
    .trim()
    .min(10, "Deskripsi minimal 10 karakter.")
    .max(5000, "Deskripsi maksimal 5.000 karakter."),
});

export const requestStatusSchema = z.object({
  request_id: z.uuid(),
  status: z.enum(REQUEST_STATUSES, "Status tidak valid."),
  // Wajib diisi bila status = ditolak (diperiksa di server action dan dijaga constraint database).
  note: z.string().trim().max(2000, "Alasan maksimal 2.000 karakter.").optional(),
});

export const requestNoteSchema = z.object({
  request_id: z.uuid(),
  // Boleh kosong: kosong berarti catatan dihapus.
  note: z.string().trim().max(2000, "Catatan maksimal 2.000 karakter."),
});

// Nomor HP: spasi, titik, tanda hubung, dan kurung dibuang; sisanya harus 8-15 digit (boleh diawali +).
const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s().-]/g, ""))
  .pipe(z.string().regex(/^\+?[0-9]{8,15}$/, "Nomor HP tidak valid. Contoh: 081234567890 atau +6281234567890."));

export const employeeProfileSchema = z.object({
  full_name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100, "Nama maksimal 100 karakter."),
  phone: phoneSchema,
  division: z.string().trim().min(2, "Divisi minimal 2 karakter.").max(80, "Divisi maksimal 80 karakter."),
});

// Admin tidak punya divisi (otomatis IT).
export const adminProfileSchema = employeeProfileSchema.omit({ division: true });
