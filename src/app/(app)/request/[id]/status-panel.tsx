"use client";

import { useActionState, useState } from "react";
import { FieldError, FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { RequestStatus } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import { setRequestStatusAction } from "../actions";

export function RequestStatusPanel({ requestId, status }: { requestId: string; status: RequestStatus }) {
  const [state, action] = useActionState<FormState, FormData>(setRequestStatusAction, {});
  const [reason, setReason] = useState("");

  const ids = (next: RequestStatus) => (
    <>
      <input type="hidden" name="request_id" value={requestId} />
      <input type="hidden" name="status" value={next} />
    </>
  );

  return (
    <aside className="panel h-fit space-y-4 p-4" aria-label="Keputusan admin">
      <h2 className="text-sm font-semibold">Keputusan admin</h2>

      {status === "menunggu" && (
        <>
          <p className="text-sm text-muted">Request ini menunggu keputusan. Terima untuk mulai dikerjakan, atau tolak dengan alasan.</p>
          <form action={action}>
            {ids("diterima")}
            <SubmitButton pendingText="Memproses…" className="btn btn-primary w-full">Terima request</SubmitButton>
          </form>
          <form action={action} className="space-y-2 border-t border-line pt-4" noValidate>
            {ids("ditolak")}
            <label htmlFor="reject-note" className="label">Alasan penolakan</label>
            <textarea id="reject-note" name="note" rows={3} maxLength={2000} required className="field"
              value={reason} onChange={(e) => setReason(e.target.value)}
              aria-invalid={Boolean(state.fieldErrors?.note)} aria-describedby="reject-hint" />
            <FieldError id="reject-note-error" message={state.fieldErrors?.note} />
            <p id="reject-hint" className="text-xs text-muted">Disimpan sebagai catatan admin dan terlihat oleh karyawan.</p>
            <SubmitButton pendingText="Memproses…" className="btn btn-secondary w-full">Tolak request</SubmitButton>
          </form>
        </>
      )}

      {status === "diterima" && (
        <>
          <p className="text-sm text-muted">Request diterima. Tandai selesai setelah perangkat diganti atau diservis.</p>
          <form action={action}>
            {ids("selesai")}
            <SubmitButton pendingText="Memproses…" className="btn btn-primary w-full">Tandai selesai</SubmitButton>
          </form>
          <form action={action} className="border-t border-line pt-4">
            {ids("menunggu")}
            <SubmitButton pendingText="Memproses…" className="btn btn-secondary w-full">Kembalikan ke menunggu keputusan</SubmitButton>
          </form>
        </>
      )}

      {status === "selesai" && (
        <>
          <p className="text-sm text-muted">Request ini sudah selesai.</p>
          <form action={action}>
            {ids("diterima")}
            <SubmitButton pendingText="Memproses…" className="btn btn-secondary w-full">Buka kembali</SubmitButton>
          </form>
        </>
      )}

      {status === "ditolak" && (
        <>
          <p className="text-sm text-muted">Request ini ditolak. Alasannya ada di bagian catatan dan terlihat oleh pemohon.</p>
          <form action={action}>
            {ids("menunggu")}
            <SubmitButton pendingText="Memproses…" className="btn btn-secondary w-full">Pertimbangkan ulang</SubmitButton>
          </form>
        </>
      )}

      <FormMessage state={state} />
    </aside>
  );
}
