import {
  ATTACHMENT_BUCKET,
  ATTACHMENT_MAX_BYTES,
  ATTACHMENT_MAX_FILES,
  ATTACHMENT_TYPES,
} from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";

/** Pemeriksaan awal di browser agar pesan cepat. Batas sebenarnya ditegakkan oleh bucket + RLS di Supabase. */
export function validateFiles(files: File[]): string | null {
  if (files.length > ATTACHMENT_MAX_FILES) return `Maksimal ${ATTACHMENT_MAX_FILES} file per unggahan.`;
  for (const f of files) {
    if (!ATTACHMENT_TYPES[f.type]) return `"${f.name}": tipe file tidak didukung. Gunakan PNG, JPG, WEBP, PDF, atau TXT.`;
    if (f.size === 0) return `"${f.name}": file kosong.`;
    if (f.size > ATTACHMENT_MAX_BYTES) return `"${f.name}": ukuran melebihi ${ATTACHMENT_MAX_BYTES / 1024 / 1024} MB.`;
  }
  return null;
}

/** Mengunggah langsung ke Storage (menghindari batas 4,5 MB body fungsi Vercel). Mengembalikan daftar error. */
export async function uploadAttachments(ticketId: string, userId: string, files: File[]): Promise<string[]> {
  const supabase = createClient();
  const errors: string[] = [];
  for (const file of files) {
    // Nama objek dibuat dari UUID + ekstensi allowlist, bukan dari nama file pengguna.
    const path = `${ticketId}/${crypto.randomUUID()}.${ATTACHMENT_TYPES[file.type]}`;
    const { error: uploadError } = await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) {
      errors.push(`${file.name}: gagal diunggah.`);
      continue;
    }
    const { error: dbError } = await supabase.from("ticket_attachments").insert({
      ticket_id: ticketId,
      uploader_id: userId,
      storage_path: path,
      file_name: file.name.slice(0, 200),
      mime_type: file.type,
      size_bytes: file.size,
    });
    if (dbError) errors.push(`${file.name}: gagal dicatat.`);
  }
  return errors;
}
