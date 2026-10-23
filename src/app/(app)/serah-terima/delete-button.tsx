"use client";

import { SubmitButton } from "@/components/submit-button";
import { deleteHandoverAction } from "./actions";

export function DeleteHandoverButton({ id, number }: { id: string; number: string }) {
  return (
    <form
      action={deleteHandoverAction}
      onSubmit={(e) => {
        if (!window.confirm(`Hapus form ${number}? Tindakan ini tidak dapat dibatalkan.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton pendingText="Menghapus…" className="btn btn-secondary text-danger">Hapus form</SubmitButton>
    </form>
  );
}
