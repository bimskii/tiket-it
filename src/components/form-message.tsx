import type { FormState } from "@/lib/validation";

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  const ok = Boolean(state.ok);
  return (
    <p
      role={ok ? "status" : "alert"}
      className={`rounded-md px-3 py-2 text-sm ${ok ? "bg-ok-bg text-ok" : "bg-danger-bg text-danger"}`}
    >
      {state.message}
    </p>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-danger">
      {message}
    </p>
  );
}
