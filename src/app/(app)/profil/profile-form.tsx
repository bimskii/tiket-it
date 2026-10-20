"use client";

import { useActionState } from "react";
import { FieldError, FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { Profile } from "@/lib/types";
import type { FormState } from "@/lib/validation";
import { updateProfileAction } from "./actions";

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action] = useActionState<FormState, FormData>(updateProfileAction, {});
  const isAdmin = profile.role === "admin";
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};

  return (
    <form action={action} className="panel space-y-5 p-5" noValidate>
      <FormMessage state={state} />

      <div>
        <label htmlFor="full_name" className="label">Nama</label>
        <input id="full_name" name="full_name" required maxLength={100} autoComplete="name" className="field"
          defaultValue={v.full_name ?? profile.full_name ?? ""}
          aria-invalid={Boolean(fe.full_name)} aria-describedby={fe.full_name ? "full_name-error" : undefined} />
        <FieldError id="full_name-error" message={fe.full_name} />
      </div>

      <div>
        <label htmlFor="phone" className="label">{isAdmin ? "Nomor telepon" : "Nomor HP"}</label>
        <input id="phone" name="phone" type="tel" required inputMode="tel" autoComplete="tel" className="field"
          placeholder="081234567890" defaultValue={v.phone ?? profile.phone ?? ""}
          aria-invalid={Boolean(fe.phone)} aria-describedby={fe.phone ? "phone-error" : undefined} />
        <FieldError id="phone-error" message={fe.phone} />
      </div>

      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" type="email" value={profile.email} readOnly disabled className="field" aria-describedby="email-hint" />
        <p id="email-hint" className="mt-1 text-xs text-muted">Email didaftarkan oleh admin dan tidak dapat diubah di sini.</p>
      </div>

      {!isAdmin && (
        <div>
          <label htmlFor="division" className="label">Divisi</label>
          <input id="division" name="division" required maxLength={80} className="field" placeholder="Contoh: Produksi"
            defaultValue={v.division ?? profile.division ?? ""}
            aria-invalid={Boolean(fe.division)} aria-describedby={fe.division ? "division-error" : undefined} />
          <FieldError id="division-error" message={fe.division} />
        </div>
      )}

      <SubmitButton>Simpan profil</SubmitButton>
    </form>
  );
}
