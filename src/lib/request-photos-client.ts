import { ATTACHMENT_MAX_BYTES, REQUEST_BUCKET, REQUEST_PHOTO_MAX_FILES, REQUEST_PHOTO_TYPES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";

const RESIZE_ABOVE_BYTES = 1.5 * 1024 * 1024;
const MAX_DIMENSION = 2000;
const HARD_LIMIT_BYTES = 30 * 1024 * 1024; // di atas ini terlalu berat diproses di browser

const isPhotoType = (type: string) => Object.hasOwn(REQUEST_PHOTO_TYPES, type);

/** Pemeriksaan saat memilih file. Ukuran akhir (setelah diperkecil) diperiksa saat unggah. */
export function validatePhotos(files: File[]): string | null {
  if (files.length > REQUEST_PHOTO_MAX_FILES) return `Maksimal ${REQUEST_PHOTO_MAX_FILES} foto per unggahan.`;
  for (const f of files) {
    if (!isPhotoType(f.type)) return `"${f.name}": hanya foto PNG, JPG, atau WEBP yang diterima.`;
    if (f.size === 0) return `"${f.name}": file kosong.`;
    if (f.size > HARD_LIMIT_BYTES) return `"${f.name}": ukuran terlalu besar (maks 30 MB sebelum diperkecil).`;
  }
  return null;
}

/** Foto dari ponsel sering lebih dari 5 MB. Perkecil di browser (maks 2000 px, JPEG); jika gagal pakai file asli. */
export async function preparePhoto(file: File): Promise<File> {
  if (!isPhotoType(file.type) || file.size <= RESIZE_ABOVE_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    const w = Math.round(bitmap.width * scale);
    const h = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff"; // PNG transparan menjadi latar putih saat disimpan sebagai JPEG
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size >= file.size) return file;
    const base = file.name.replace(/\.[^.]+$/, "") || "foto";
    return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

/** Unggah langsung ke Storage; kebijakan bucket + RLS yang menegakkan akses, tipe, dan ukuran. */
export async function uploadRequestPhotos(requestId: string, userId: string, files: File[]): Promise<string[]> {
  const supabase = createClient();
  const errors: string[] = [];
  for (const original of files) {
    const file = await preparePhoto(original);
    if (file.size > ATTACHMENT_MAX_BYTES) {
      errors.push(`${original.name}: masih lebih dari ${ATTACHMENT_MAX_BYTES / 1024 / 1024} MB setelah diperkecil.`);
      continue;
    }
    const path = `${requestId}/${crypto.randomUUID()}.${REQUEST_PHOTO_TYPES[file.type]}`;
    const { error: uploadError } = await supabase.storage
      .from(REQUEST_BUCKET)
      .upload(path, file, { contentType: file.type, upsert: false });
    if (uploadError) {
      errors.push(`${original.name}: gagal diunggah.`);
      continue;
    }
    const { error: dbError } = await supabase.from("request_attachments").insert({
      request_id: requestId,
      uploader_id: userId,
      storage_path: path,
      file_name: file.name.slice(0, 200),
      mime_type: file.type,
      size_bytes: file.size,
    });
    if (dbError) errors.push(`${original.name}: gagal dicatat.`);
  }
  return errors;
}
