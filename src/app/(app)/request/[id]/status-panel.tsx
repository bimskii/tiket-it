"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { RequestStatus } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import { updateRequestStatusAction } from "../actions";

export function RequestStatusPanel({ requestId, status }: { requestId: string; status: RequestStatus }) {
  const [state, action] = useActionState<FormState, FormData>(updateRequestStatusAction, {});
  const done = status === "selesai";
  return (
    <aside className="panel h-fit space-y-3 p-4" aria-label="Tindakan admin">
      <h2 className="text-sm font-semibold">Tindakan admin</h2>
      <p className="text-sm text-muted">
        {done ? "Request ini sudah selesai." : "Request ini belum selesai. Tandai selesai setelah perangkat diganti atau diservis."}
      </p>
      <form action={action} className="space-y-2">
        <input type="hidden" name="request_id" value={requestId} />
        <input type="hidden" name="status" value={done ? "belum" : "selesai"} />
        <FormMessage state={state} />
        <SubmitButton
          pendingText="Menyimpan…"
          className={`btn w-full ${done ? "btn-secondary" : "btn-primary"}`}
        >
          {done ? "Kembalikan ke belum selesai" : "Tandai selesai"}
        </SubmitButton>
      </form>
    </aside>
  );
}
