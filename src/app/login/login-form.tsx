"use client";

import { useActionState } from "react";
import { FieldError, FormMessage } from "@/components/form-message";
import { SubmitButton } from "@/components/submit-button";
import type { FormState } from "@/lib/validation";
import { loginAction } from "./actions";

export function LoginForm() {
  const [state, action] = useActionState<FormState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input
          id="email" name="email" type="email" autoComplete="username" required
          defaultValue={state.values?.email}
          className="field" aria-invalid={Boolean(state.fieldErrors?.email)}
          aria-describedby={state.fieldErrors?.email ? "email-error" : undefined}
        />
        <FieldError id="email-error" message={state.fieldErrors?.email} />
      </div>
      <div>
        <label htmlFor="password" className="label">Kata sandi</label>
        <input
          id="password" name="password" type="password" autoComplete="current-password" required
          className="field" aria-invalid={Boolean(state.fieldErrors?.password)}
          aria-describedby={state.fieldErrors?.password ? "password-error" : undefined}
        />
        <FieldError id="password-error" message={state.fieldErrors?.password} />
      </div>
      <SubmitButton pendingText="Masuk…" className="btn btn-primary w-full">Masuk</SubmitButton>
    </form>
  );
}
