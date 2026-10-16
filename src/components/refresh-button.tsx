"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** Memuat ulang data halaman saat ini dari server tanpa reload penuh. */
export function RefreshButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className="btn btn-secondary"
      disabled={pending}
      aria-busy={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      {pending ? "Memuat…" : "Muat ulang"}
    </button>
  );
}
