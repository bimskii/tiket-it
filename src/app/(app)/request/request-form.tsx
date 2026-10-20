"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { FieldError, FormMessage } from "@/components/form-message";
import { ATTACHMENT_MAX_BYTES, REQUEST_PHOTO_ACCEPT, REQUEST_PHOTO_MAX_FILES } from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import { uploadRequestPhotos, validatePhotos } from "@/lib/request-photos-client";
import type { Category } from "@/lib/types";
import type { FormState } from "@/lib/validation";
import { createRequestAction } from "./actions";

export function RequestForm({
  categories,
  userId,
  defaultName,
  defaultDivision,
}: {
  categories: Pick<Category, "id" | "name">[];
  userId: string;
  defaultName: string;
  defaultDivision: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, setState] = useState<FormState>({});
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "saving" | "uploading">("idle");
  const busy = phase !== "idle";

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    const next = [...files, ...picked];
    const err = validatePhotos(next);
    setFileError(err);
    if (!err) setFiles(next);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget; // harus diambil sebelum await
    const err = validatePhotos(files);
    if (err) return setFileError(err);

    setState({});
    setPhase("saving");
    const result = await createRequestAction(new FormData(form));
    if (!result.ok || !result.requestId) {
      setState(result);
      setPhase("idle");
      return;
    }

    let photoErrors: string[] = [];
    if (files.length > 0) {
      setPhase("uploading");
      photoErrors = await uploadRequestPhotos(result.requestId, userId, files);
    }

    // Request sudah tercatat: kosongkan form agar tidak terkirim ganda.
    form.reset();
    setFiles([]);
    setFileError(null);
    setPhase("idle");
    setState(
      photoErrors.length > 0
        ? {
            message: `Request ${result.requestNumber} terkirim, tetapi sebagian foto gagal: ${photoErrors.join(" ")} Tambahkan lagi dari halaman detail request.`,
          }
        : { ok: true, message: `Request ${result.requestNumber} terkirim. Teknisi akan menindaklanjutinya.` },
    );
    router.refresh();
  }

  const fe = state.fieldErrors ?? {};

  return (
    <form ref={formRef} onSubmit={onSubmit} className="panel space-y-5 p-5" noValidate>
      <FormMessage state={state} />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="requester_name" className="label">Nama</label>
          <input id="requester_name" name="requester_name" required maxLength={100} defaultValue={defaultName} className="field"
            autoComplete="name" aria-invalid={Boolean(fe.requester_name)} aria-describedby={fe.requester_name ? "name-error" : undefined} />
          <FieldError id="name-error" message={fe.requester_name} />
        </div>
        <div>
          <label htmlFor="division" className="label">Divisi</label>
          <input id="division" name="division" required maxLength={80} className="field" placeholder="Contoh: Produksi" defaultValue={defaultDivision}
            aria-invalid={Boolean(fe.division)} aria-describedby={fe.division ? "division-error" : undefined} />
          <FieldError id="division-error" message={fe.division} />
        </div>
      </div>

      <div>
        <label htmlFor="category_id" className="label">Kategori permintaan</label>
        <select id="category_id" name="category_id" required defaultValue="" className="field"
          aria-invalid={Boolean(fe.category_id)} aria-describedby={fe.category_id ? "category-error" : undefined}>
          <option value="" disabled>Pilih kategori</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <FieldError id="category-error" message={fe.category_id} />
      </div>

      <div>
        <label htmlFor="description" className="label">Deskripsi</label>
        <textarea id="description" name="description" required rows={5} maxLength={5000} className="field"
          placeholder="Jelaskan perangkat yang dimaksud, kondisinya, dan apa yang Anda butuhkan."
          aria-invalid={Boolean(fe.description)} aria-describedby={fe.description ? "desc-error" : undefined} />
        <FieldError id="desc-error" message={fe.description} />
      </div>

      <div>
        <label htmlFor="photos" className="label">Foto <span className="font-normal text-muted">(opsional)</span></label>
        {/* Tanpa atribut name: foto tidak ikut ke server action, melainkan diunggah langsung ke Storage. */}
        <input id="photos" type="file" multiple accept={REQUEST_PHOTO_ACCEPT} onChange={onPickFiles} disabled={busy}
          className="field file:mr-3 file:rounded file:border-0 file:bg-canvas file:px-3 file:py-1 file:text-sm" aria-describedby="photos-hint" />
        <p id="photos-hint" className="mt-1 text-xs text-muted">
          Maksimal {REQUEST_PHOTO_MAX_FILES} foto (PNG, JPG, WEBP). Foto besar otomatis diperkecil; batas akhir {ATTACHMENT_MAX_BYTES / 1024 / 1024} MB per foto.
        </p>
        {fileError && <p role="alert" className="mt-1 text-sm text-danger">{fileError}</p>}
        {files.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded bg-canvas px-3 py-1.5">
                <span className="truncate">{f.name} <span className="text-muted">({formatBytes(f.size)})</span></span>
                {!busy && (
                  <button type="button" className="text-accent-text hover:underline"
                    onClick={() => { setFiles(files.filter((_, j) => j !== i)); setFileError(null); }}>
                    Hapus
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      <button type="submit" className="btn btn-primary" disabled={busy} aria-busy={busy}>
        {phase === "saving" ? "Mengirim request…" : phase === "uploading" ? "Mengunggah foto…" : "Kirim request"}
      </button>
    </form>
  );
}
