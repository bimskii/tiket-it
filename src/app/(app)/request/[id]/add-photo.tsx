"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { REQUEST_PHOTO_ACCEPT, REQUEST_PHOTO_MAX_FILES } from "@/lib/constants";
import { uploadRequestPhotos, validatePhotos } from "@/lib/request-photos-client";

export function AddRequestPhoto({ requestId, userId }: { requestId: string; userId: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setError(null);
    const invalid = validatePhotos(files);
    if (invalid) {
      setError(invalid);
      e.target.value = "";
      return;
    }
    setBusy(true);
    const errors = await uploadRequestPhotos(requestId, userId, files);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
    if (errors.length > 0) setError(errors.join(" "));
    router.refresh();
  }

  return (
    <div className="mt-3">
      <label htmlFor="add-photo" className="label">Tambah foto</label>
      <input ref={inputRef} id="add-photo" type="file" multiple accept={REQUEST_PHOTO_ACCEPT} onChange={onChange} disabled={busy}
        className="field file:mr-3 file:rounded file:border-0 file:bg-canvas file:px-3 file:py-1 file:text-sm" aria-describedby="add-photo-hint" />
      <p id="add-photo-hint" className="mt-1 text-xs text-muted">
        {busy ? "Mengunggah…" : `Maks. ${REQUEST_PHOTO_MAX_FILES} foto sekali unggah. PNG, JPG, WEBP.`}
      </p>
      {error && <p role="alert" className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
}
