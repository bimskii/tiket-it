import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import logo from "@/assets/logo-wordmark.png";
import { requireAdmin } from "@/lib/auth";
import {
  HANDOVER_ACCESSORIES,
  HANDOVER_ACCESSORY_LABEL,
  HANDOVER_CONDITIONS,
  HANDOVER_CONDITION_LABEL,
  HANDOVER_PURPOSES,
  HANDOVER_PURPOSE_LABEL,
} from "@/lib/constants";
import { formatDate, formatDateTime, personName } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { HandoverDetail } from "@/lib/types";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Cetak form serah terima" };

/** Kotak centang digambar dengan SVG agar tercetak sama di semua browser (tanpa bergantung pada font). */
function Box({ checked, label, wrap = false, className = "" }: { checked: boolean; label: string; wrap?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-start gap-1.5 ${wrap ? "min-w-0" : "mr-4 whitespace-nowrap"} ${className}`}>
      <span className="mt-px inline-flex size-3.5 shrink-0 items-center justify-center border border-neutral-800" aria-hidden="true">
        {checked && (
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8.5l3.2 3.2L13 4.5" />
          </svg>
        )}
      </span>
      <span className={wrap ? "min-w-0 break-words" : undefined}>{label}</span>
      <span className="sr-only">{checked ? "(dipilih)" : "(tidak dipilih)"}</span>
    </span>
  );
}

/** Label kecil di atas nilai: lebih hemat tinggi daripada baris label-kiri/nilai-kanan. */
function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-[11px] tracking-wide text-neutral-500 uppercase">{label}</dt>
      <dd className="border-b border-neutral-300 pb-1 text-sm font-medium break-words">{children}</dd>
    </div>
  );
}

function Section({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`mt-5 break-inside-avoid ${className}`}>
      <h2 className="mb-2 border-b border-neutral-800 pb-1 text-xs font-bold tracking-wide uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Signature({ role, name }: { role: string; name: string }) {
  return (
    <div className="break-inside-avoid text-center">
      <p className="text-sm font-medium">{role}</p>
      <div className="h-28" aria-hidden="true" />
      <p className="border-t border-neutral-800 pt-1 text-sm font-medium">{name}</p>
    </div>
  );
}

export default async function PrintHandoverPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const user = await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("handovers")
    .select(
      "id, handover_number, user_name, user_position, user_division, user_phone, user_email, device_type, device_brand, device_model, condition, accessories, ticket_number, purpose, purpose_other, handover_date, notes, officer:profiles!handovers_created_by_fkey(full_name, email)",
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Gagal memuat form: ${error.message}`);
  if (!data) notFound();
  const h = data as unknown as HandoverDetail;
  const printedAt = formatDateTime(new Date().toISOString());

  return (
    <div className="min-h-screen bg-neutral-100 px-4 py-6 print:min-h-0 print:bg-white print:p-0">
      {/* Form memenuhi seluruh kertas A4: margin halaman 0, jarak tepi diatur lewat padding artikel. */}
      <style>{`@media print { @page { size: A4 portrait; margin: 0; } html, body { margin: 0; padding: 0; } }`}</style>
      <div className="mx-auto mb-4 flex w-[210mm] max-w-full flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/serah-terima/${h.id}`} className="text-sm text-accent-text hover:underline">← Kembali ke form</Link>
        <PrintButton />
      </div>

      {/* Satu lembar A4 penuh (210 x 297 mm): tinggi dikunci, kolom Catatan melebar mengisi sisa ruang,
          sehingga tanda tangan & footer selalu berada di bagian bawah kertas. Jarak tepi 12-14 mm
          (printer rumahan/kantor umumnya tidak bisa mencetak sampai ke tepi kertas). */}
      <article className="mx-auto flex min-h-[297mm] w-[210mm] flex-col bg-white px-[14mm] py-[12mm] text-[13px] leading-snug text-neutral-900 shadow-sm print:mx-0 print:h-[296mm] print:min-h-0 print:overflow-hidden print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-neutral-900 pb-4">
          <Image src={logo} alt="B&B Zipper" priority className="h-10 w-auto" />
          <div className="text-right">
            <h1 className="text-lg font-bold tracking-wide uppercase">Form Serah Terima Perangkat IT</h1>
            <p className="text-neutral-600">
              No. {h.handover_number} · Tanggal serah terima:{" "}
              <span className="font-semibold text-neutral-900">{formatDate(h.handover_date)}</span>
            </p>
          </div>
        </header>

        <Section title="A. Data user">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
            <Field label="Nama">{h.user_name}</Field>
            <Field label="Jabatan">{h.user_position}</Field>
            <Field label="Divisi">{h.user_division}</Field>
            <Field label="Nomor telepon">{h.user_phone}</Field>
            <Field label="Email" className="col-span-2">{h.user_email}</Field>
          </dl>
        </Section>

        <Section title="B. Detail perangkat">
          <dl className="grid grid-cols-3 gap-x-6 gap-y-3">
            <Field label="Jenis perangkat">{h.device_type}</Field>
            <Field label="Merk">{h.device_brand}</Field>
            <Field label="Model">{h.device_model}</Field>
            <Field label="Kondisi">
              {HANDOVER_CONDITIONS.map((c) => <Box key={c} checked={h.condition === c} label={HANDOVER_CONDITION_LABEL[c]} />)}
            </Field>
            <Field label="Kelengkapan" className="col-span-2">
              {HANDOVER_ACCESSORIES.map((a) => <Box key={a} checked={h.accessories.includes(a)} label={HANDOVER_ACCESSORY_LABEL[a]} />)}
            </Field>
            <Field label="Nomor tiket" className="col-span-3">{h.ticket_number || "—"}</Field>
          </dl>
        </Section>

        <Section title="C. Tujuan serah terima">
          {/* "Lainnya" boleh berisi keterangan panjang: teksnya dibungkus agar tidak keluar dari tepi kertas. */}
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {HANDOVER_PURPOSES.map((p) => {
              const isOther = p === "lainnya";
              return (
                <Box
                  key={p}
                  checked={h.purpose === p}
                  wrap={isOther}
                  className={isOther ? "flex-1 basis-[60mm]" : ""}
                  label={isOther && h.purpose === "lainnya" && h.purpose_other ? `Lainnya: ${h.purpose_other}` : HANDOVER_PURPOSE_LABEL[p]}
                />
              );
            })}
          </div>
        </Section>

        <Section title="D. Catatan" className="flex min-h-24 flex-1 flex-col">
          {/* Newline dilipat menjadi spasi agar tingginya terbatas (maks. 300 karakter = sekitar 3 baris). */}
          <p className="min-h-16 flex-1 border border-neutral-400 p-2.5 text-sm break-words whitespace-normal">{h.notes ?? ""}</p>
        </Section>

        <section className="mt-5 break-inside-avoid border border-neutral-400 p-3.5" aria-label="Pernyataan">
          <h2 className="mb-1 text-sm font-semibold">Pernyataan</h2>
          <p>
            Dengan menandatangani formulir ini, saya menyatakan telah menerima perangkat sebagaimana tercantum di atas
            dan akan menjaga serta merawat perangkat tersebut dengan baik selama berada dalam penguasaan saya.
          </p>
        </section>

        <section className="mx-auto mt-6 grid w-full max-w-[160mm] grid-cols-2 gap-20" aria-label="Tanda tangan">
          <Signature role="Penerima (User)" name={h.user_name} />
          <Signature role="Petugas IT" name={personName(h.officer)} />
        </section>

        <footer className="mt-5 border-t border-neutral-300 pt-2 text-[10px] text-neutral-500">
          Dicetak dari IT Helpdesk pada {printedAt} oleh {personName(user)}.
        </footer>
      </article>
    </div>
  );
}
