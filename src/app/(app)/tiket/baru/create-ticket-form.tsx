"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FieldError, FormMessage } from "@/components/form-message";
import { uploadAttachments, validateFiles } from "@/lib/attachments-client";
import {
  ATTACHMENT_ACCEPT,
  ATTACHMENT_MAX_BYTES,
  ATTACHMENT_MAX_FILES,
  PRIORITIES,
  PRIORITY_LABEL,
} from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import type { Category } from "@/lib/types";
import type { FormState } from "@/lib/validation";
import { createTicketAction } from "../actions";

export function CreateTicketForm({ categories, userId }: { categories: Pick<Category, "id" | "name">[]; userId: string }) {
  const router = useRouter();
  const [state, setState] = useState<FormState>({});
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "saving" | "uploading">("idle");

  const busy = phase !== "idle";
  const created = Boolean(state.ticketId);

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    const next = [...files, ...picked];
    const err = validateFiles(next);
    setFileError(err);
    if (!err) setFiles(next);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || created) return;
    const err = validateFiles(files);
    if (err) return setFileError(err);

    setState({});
    setPhase("saving");
    const result = await createTicketAction(new FormData(e.currentTarget));
    if (!result.ok || !result.ticketId) {
      setState(result);
      setPhase("idle");
      return;
    }

    if (files.length > 0) {
      setPhase("uploading");
      const errors = await uploadAttachments(result.ticketId, userId, files);
      if (errors.length > 0) {
        setState({
          ticketId: result.ticketId,
          message: `Tiket sudah dibuat, tetapi sebagian lampiran gagal: ${errors.join(" ")} Anda bisa menambahkannya lagi dari halaman tiket.`,
        });
        setPhase("idle");
        return;
      }
    }
    router.push(`/tiket/${result.ticketId}`);
  }

  const fe = state.fieldErrors ?? {};

  return (
    <form onSubmit={onSubmit} className="panel space-y-5 p-5" noValidate>
      <FormMessage state={state} />
      {created && (
        <Link href={`/tiket/${state.ticketId}`} className="btn btn-primary">Buka tiket</Link>
      )}

      <div>
        <label htmlFor="title" className="label">Judul</label>
        <input id="title" name="title" required maxLength={150} className="field" disabled={created}
          placeholder="Contoh: Laptop tidak bisa terhubung ke Wi-Fi kantor"
          aria-invalid={Boolean(fe.title)} aria-describedby={fe.title ? "title-error" : undefined} />
        <FieldError id="title-error" message={fe.title} />
      </div>

      <div>
        <label htmlFor="description" className="label">Deskripsi</label>
        <textarea id="description" name="description" required rows={6} maxLength={5000} className="field" disabled={created}
          placeholder="Jelaskan apa yang terjadi, sejak kapan, dan langkah yang sudah Anda coba."
          aria-invalid={Boolean(fe.description)} aria-describedby={fe.description ? "description-error" : undefined} />
        <FieldError id="description-error" message={fe.description} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="category_id" className="label">Kategori</label>
          <select id="category_id" name="category_id" required defaultValue="" className="field" disabled={created}
            aria-invalid={Boolean(fe.category_id)} aria-describedby={fe.category_id ? "category-error" : undefined}>
            <option value="" disabled>Pilih kategori</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <FieldError id="category-error" message={fe.category_id} />
        </div>
        <div>
          <label htmlFor="priority" className="label">Prioritas</label>
          <select id="priority" name="priority" required defaultValue="sedang" className="field" disabled={created}
            aria-invalid={Boolean(fe.priority)}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}
          </select>
          <FieldError id="priority-error" message={fe.priority} />
        </div>
      </div>

      <div>
        <label htmlFor="files" className="label">Lampiran <span className="font-normal text-muted">(opsional)</span></label>
        {/* Tanpa atribut name: file tidak ikut terkirim ke server action, melainkan diunggah langsung ke Storage. */}
        <input id="files" type="file" multiple accept={ATTACHMENT_ACCEPT} onChange={onPickFiles} disabled={created || busy}
          className="field file:mr-3 file:rounded file:border-0 file:bg-canvas file:px-3 file:py-1 file:text-sm"
          aria-describedby="files-hint" />
        <p id="files-hint" className="mt-1 text-xs text-muted">
          Maksimal {ATTACHMENT_MAX_FILES} file, masing-masing {ATTACHMENT_MAX_BYTES / 1024 / 1024} MB. Format: PNG, JPG, WEBP, PDF, TXT.
        </p>
        {fileError && <p role="alert" className="mt-1 text-sm text-danger">{fileError}</p>}
        {files.length > 0 && (
          <ul className="mt-2 space-y-1 text-sm">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded bg-canvas px-3 py-1.5">
                <span className="truncate">{f.name} <span className="text-muted">({formatBytes(f.size)})</span></span>
                {!busy && !created && (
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

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-primary" disabled={busy || created} aria-busy={busy}>
          {phase === "saving" ? "Membuat tiket…" : phase === "uploading" ? "Mengunggah lampiran…" : "Kirim tiket"}
        </button>
        <Link href="/tiket" className="btn btn-secondary">Batal</Link>
      </div>
    </form>
  );
}
