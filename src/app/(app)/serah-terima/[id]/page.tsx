import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { todayJakarta } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { HandoverDetail } from "@/lib/types";
import { DeleteHandoverButton } from "../delete-button";
import { HandoverForm } from "../handover-form";

export const metadata: Metadata = { title: "Form serah terima" };

export default async function HandoverDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  await requireAdmin();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("handovers")
    .select(
      "id, handover_number, user_name, user_position, user_division, user_phone, user_email, device_type, device_brand, device_model, condition, accessories, ticket_number, purpose, purpose_other, handover_date",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Gagal memuat form: ${error.message}`);
  if (!data) notFound();
  const handover = data as unknown as HandoverDetail;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/dashboard?tab=serah-terima" className="text-sm text-accent-text hover:underline">← Kembali</Link>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-muted">{handover.handover_number}</p>
          <h1 className="text-xl font-semibold">Form serah terima perangkat IT</h1>
        </div>
        <Link href={`/serah-terima/${handover.id}/cetak`} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
          Cetak form
        </Link>
      </div>

      <HandoverForm handover={handover} defaultDate={todayJakarta()} />

      <section className="panel space-y-2 p-5" aria-labelledby="hapus-h">
        <h2 id="hapus-h" className="text-sm font-semibold">Hapus form</h2>
        <p className="text-sm text-muted">Form yang dihapus tidak dapat dikembalikan.</p>
        <DeleteHandoverButton id={handover.id} number={handover.handover_number} />
      </section>
    </div>
  );
}
