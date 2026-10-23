import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { HANDOVER_PURPOSE_LABEL } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { HandoverRow } from "@/lib/types";

const LIMIT = 100;

export async function HandoverList() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("handovers")
    .select("id, handover_number, user_name, user_division, device_type, device_brand, device_model, purpose, purpose_other, handover_date")
    .order("handover_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(LIMIT);
  if (error) throw new Error(`Gagal memuat form serah terima: ${error.message}`);
  const rows = (data ?? []) as unknown as HandoverRow[];

  return (
    <section className="space-y-4" aria-label="Form serah terima perangkat">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Form serah terima perangkat IT yang sudah dibuat. Dapat diedit, dicetak ulang, atau dihapus.</p>
        <Link href="/serah-terima/baru" className="btn btn-primary">Buat form serah terima</Link>
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="Belum ada form serah terima"
          hint="Buat form saat menyerahkan perangkat ke karyawan, lalu cetak untuk ditandatangani."
          action={<Link href="/serah-terima/baru" className="btn btn-primary">Buat form pertama</Link>}
        />
      ) : (
        <>
          <div className="panel overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">No. form</th>
                  <th scope="col" className="px-4 py-3 font-medium">Tanggal</th>
                  <th scope="col" className="px-4 py-3 font-medium">User</th>
                  <th scope="col" className="px-4 py-3 font-medium">Perangkat</th>
                  <th scope="col" className="px-4 py-3 font-medium">Tujuan</th>
                  <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-accent-soft/50">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Link href={`/serah-terima/${r.id}`} className="font-medium text-accent-text hover:underline">{r.handover_number}</Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(r.handover_date)}</td>
                    <td className="px-4 py-3">
                      {r.user_name}
                      <span className="block text-xs text-muted">{r.user_division}</span>
                    </td>
                    <td className="px-4 py-3">
                      {r.device_type}
                      <span className="block text-xs text-muted">{r.device_brand} {r.device_model}</span>
                    </td>
                    <td className="px-4 py-3">
                      {HANDOVER_PURPOSE_LABEL[r.purpose]}
                      {r.purpose === "lainnya" && r.purpose_other && <span className="block text-xs text-muted">{r.purpose_other}</span>}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Link href={`/serah-terima/${r.id}`} className="text-accent-text hover:underline">Edit</Link>
                      <span aria-hidden="true" className="px-2 text-line">|</span>
                      <Link href={`/serah-terima/${r.id}/cetak`} target="_blank" rel="noopener noreferrer" className="text-accent-text hover:underline">Cetak</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length === LIMIT && <p className="text-sm text-muted">Menampilkan {LIMIT} form terbaru.</p>}
        </>
      )}
    </section>
  );
}
