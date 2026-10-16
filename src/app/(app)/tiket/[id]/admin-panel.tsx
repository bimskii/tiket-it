"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { STATUSES, STATUS_LABEL, type TicketStatus } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import { assignTicketAction, updateStatusAction } from "../actions";

type AdminOption = { id: string; name: string };

export function AdminPanel({
  ticketId, status, assignedTo, currentUserId, admins,
}: {
  ticketId: string;
  status: TicketStatus;
  assignedTo: string | null;
  currentUserId: string;
  admins: AdminOption[];
}) {
  const [statusState, statusAction] = useActionState<FormState, FormData>(updateStatusAction, {});
  const [takeState, takeAction] = useActionState<FormState, FormData>(assignTicketAction, {});
  const [assignState, assignAction] = useActionState<FormState, FormData>(assignTicketAction, {});

  return (
    <aside className="panel h-fit space-y-5 p-4" aria-label="Tindakan admin">
      <h2 className="text-sm font-semibold">Tindakan admin</h2>

      <form action={statusAction} className="space-y-2">
        <input type="hidden" name="ticket_id" value={ticketId} />
        <label htmlFor="status" className="label">Status</label>
        <select key={status} id="status" name="status" defaultValue={status} className="field">
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <FormMessage state={statusState} />
        <SubmitButton className="btn btn-secondary w-full">Simpan status</SubmitButton>
      </form>

      <div className="space-y-2 border-t border-line pt-4">
        {assignedTo !== currentUserId && (
          <form action={takeAction} className="space-y-2">
            <input type="hidden" name="ticket_id" value={ticketId} />
            <input type="hidden" name="assignee" value="self" />
            <FormMessage state={takeState} />
            <SubmitButton pendingText="Mengambil…" className="btn btn-primary w-full">
              {assignedTo ? "Ambil alih tiket" : "Ambil tiket"}
            </SubmitButton>
          </form>
        )}
        <form action={assignAction} className="space-y-2 pt-2">
          <input type="hidden" name="ticket_id" value={ticketId} />
          <label htmlFor="assignee" className="label">Tugaskan kepada</label>
          <select key={assignedTo ?? "none"} id="assignee" name="assignee" defaultValue={assignedTo ?? "none"} className="field">
            <option value="none">Belum ditugaskan</option>
            {admins.map((a) => (
              <option key={a.id} value={a.id}>{a.name}{a.id === currentUserId ? " (saya)" : ""}</option>
            ))}
          </select>
          <FormMessage state={assignState} />
          <SubmitButton className="btn btn-secondary w-full">Simpan penugasan</SubmitButton>
        </form>
      </div>
    </aside>
  );
}
