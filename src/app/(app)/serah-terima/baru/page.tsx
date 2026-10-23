import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { todayJakarta } from "@/lib/format";
import { HandoverForm } from "../handover-form";

export const metadata: Metadata = { title: "Buat form serah terima" };

export default async function NewHandoverPage() {
  await requireAdmin();
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/dashboard?tab=serah-terima" className="text-sm text-accent-text hover:underline">← Kembali</Link>
      <div>
        <h1 className="text-xl font-semibold">Form serah terima perangkat IT</h1>
        <p className="mt-1 text-sm text-muted">Setelah disimpan, form dapat diedit, dicetak, atau dihapus dari daftar.</p>
      </div>
      <HandoverForm defaultDate={todayJakarta()} />
    </div>
  );
}
