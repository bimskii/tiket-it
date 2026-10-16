"use client";

import { useActionState, useEffect, useState } from "react";
import { FieldError, FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { FormState } from "@/lib/validation";
import { addCommentAction } from "../actions";

export function CommentForm({ ticketId }: { ticketId: string }) {
  const [state, action] = useActionState<FormState, FormData>(addCommentAction, {});
  const [body, setBody] = useState("");

  useEffect(() => {
    if (state.ok) setBody("");
  }, [state]);

  return (
    <form action={action} className="panel space-y-3 p-4" noValidate>
      <input type="hidden" name="ticket_id" value={ticketId} />
      <label htmlFor="body" className="label">Tambah balasan</label>
      <textarea id="body" name="body" rows={4} maxLength={5000} required className="field"
        value={body} onChange={(e) => setBody(e.target.value)}
        aria-invalid={Boolean(state.fieldErrors?.body)}
        aria-describedby={state.fieldErrors?.body ? "body-error" : undefined} />
      <FieldError id="body-error" message={state.fieldErrors?.body} />
      <FormMessage state={state} />
      <SubmitButton pendingText="Mengirim…">Kirim balasan</SubmitButton>
    </form>
  );
}
