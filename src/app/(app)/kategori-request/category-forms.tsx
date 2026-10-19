"use client";

import { useActionState, useEffect, useState } from "react";
import { FieldError, FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { Category } from "@/lib/types";
import type { FormState } from "@/lib/validation";
import { createRequestCategoryAction, updateRequestCategoryAction } from "./actions";

export function RequestCategoryCreateForm() {
  const [state, action] = useActionState<FormState, FormData>(createRequestCategoryAction, {});
  const [name, setName] = useState("");
  useEffect(() => {
    if (state.ok) setName("");
  }, [state]);

  return (
    <form action={action} className="panel space-y-3 p-4" noValidate>
      <label htmlFor="new-req-name" className="label">Tambah kategori request</label>
      <div className="flex flex-wrap gap-2">
        <input id="new-req-name" name="name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)}
          className="field max-w-xs" placeholder="Contoh: Penggantian monitor"
          aria-invalid={Boolean(state.fieldErrors?.name)} aria-describedby={state.fieldErrors?.name ? "new-req-name-error" : undefined} />
        <SubmitButton>Tambah</SubmitButton>
      </div>
      <FieldError id="new-req-name-error" message={state.fieldErrors?.name} />
      <FormMessage state={state} />
    </form>
  );
}

export function RequestCategoryRow({ category }: { category: Category }) {
  const [state, action] = useActionState<FormState, FormData>(updateRequestCategoryAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-3 px-4 py-3" noValidate>
      <input type="hidden" name="id" value={category.id} />
      <label className="sr-only" htmlFor={`name-${category.id}`}>Nama kategori</label>
      <input id={`name-${category.id}`} name="name" defaultValue={category.name} required maxLength={60} className="field max-w-xs" />
      <select name="is_active" defaultValue={String(category.is_active)} className="field w-auto" aria-label="Status kategori">
        <option value="true">Aktif</option>
        <option value="false">Nonaktif</option>
      </select>
      <SubmitButton className="btn btn-secondary">Simpan</SubmitButton>
      <span className="min-w-0 text-sm" aria-live="polite">
        {state.message && <FormMessage state={state} />}
        {state.fieldErrors?.name && <span className="text-danger">{state.fieldErrors.name}</span>}
      </span>
    </form>
  );
}
