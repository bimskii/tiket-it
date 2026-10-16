"use client";

import { useActionState } from "react";
import { FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import { ROLES, ROLE_LABEL, type UserRole } from "@/lib/constants";
import type { FormState } from "@/lib/validation";
import { setRoleAction } from "./actions";

export function RoleForm({ userId, role, name }: { userId: string; role: UserRole; name: string }) {
  const [state, action] = useActionState<FormState, FormData>(setRoleAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="user_id" value={userId} />
      <select key={role} name="role" defaultValue={role} className="field w-auto" aria-label={`Peran untuk ${name}`}>
        {ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
      </select>
      <SubmitButton className="btn btn-secondary">Simpan</SubmitButton>
      {state.message && <FormMessage state={state} />}
    </form>
  );
}
