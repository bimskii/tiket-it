"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { uploadAttachments, validateFiles } from "@/lib/attachments-client";
import { ATTACHMENT_ACCEPT, ATTACHMENT_MAX_BYTES, ATTACHMENT_MAX_FILES } from "@/lib/constants";

export function AddAttachment({ ticketId, userId }: { ticketId: string; userId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    const invalid = validateFiles(files);
    if (invalid) {
      setError(invalid);
      e.target.value = "";
      return;
    }
    setBusy(true);
    const errors = await uploadAttachments(ticketId, userId, files);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
    if (errors.length > 0) setError(errors.join(" "));
    router.refresh();
  }

  return (
    <div className="mt-3">
      <label htmlFor="add-file" className="label">Tambah lampiran</label>
      <input ref={inputRef} id="add-file" type="file" multiple accept={ATTACHMENT_ACCEPT} onChange={onChange} disabled={busy}
        className="field file:mr-3 file:rounded file:border-0 file:bg-canvas file:px-3 file:py-1 file:text-sm" aria-describedby="add-file-hint" />
      <p id="add-file-hint" className="mt-1 text-xs text-muted">
        {busy ? "Mengunggah…" : `Maks. ${ATTACHMENT_MAX_FILES} file, ${ATTACHMENT_MAX_BYTES / 1024 / 1024} MB per file. PNG, JPG, WEBP, PDF, TXT.`}
      </p>
      {error && <p role="alert" className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}
