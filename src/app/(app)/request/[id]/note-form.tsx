"use client";

import { useActionState, useEffect, useState } from "react";
import { FieldError, FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { FormState } from "@/lib/validation";
import { updateRequestNoteAction } from "../actions";

export function RequestNoteForm({ requestId, note }: { requestId: string; note: string }) {
  const [state, action] = useActionState<FormState, FormData>(updateRequestNoteAction, {});
  const [text, setText] = useState(note);
  useEffect(() => setText(note), [note]);

  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="request_id" value={requestId} />
      <label htmlFor="note" className="sr-only">Catatan admin</label>
      <textarea id="note" name="note" rows={4} maxLength={2000} className="field" value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Contoh: Menunggu stok mouse baru, estimasi 3 hari kerja."
        aria-invalid={Boolean(state.fieldErrors?.note)} aria-describedby="note-hint" />
      <FieldError id="note-error" message={state.fieldErrors?.note} />
      <p id="note-hint" className="text-xs text-muted">
        Catatan ini terlihat oleh karyawan pemohon. Kosongkan lalu simpan untuk menghapusnya.
      </p>
      <FormMessage state={state} />
      <SubmitButton pendingText="Menyimpan…">Simpan catatan</SubmitButton>
    </form>
  );
}
