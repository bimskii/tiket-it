import type { Metadata } from "next";
import Link from "next/link";
import { RefreshButton } from "@/components/refresh-button";
import { requireAdmin } from "@/lib/auth";
import { HandoverList } from "./handover-list";

export const metadata: Metadata = { title: "Serah terima" };

export default async function HandoverIndexPage() {
  await requireAdmin();
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Serah terima perangkat</h1>
          <p className="mt-1 text-sm text-muted">Form yang sudah dibuat dapat diedit, dicetak ulang, atau dihapus.</p>
        </div>
        <div className="flex items-center gap-2">
          <RefreshButton />
          <Link href="/serah-terima/baru" className="btn btn-primary">Buat form serah terima</Link>
        </div>
      </div>
      <HandoverList />
    </div>
  );
}
