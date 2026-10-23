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
      <dt className="text-[10px] tracking-wide text-neutral-500 uppercase">{label}</dt>
      <dd className="border-b border-neutral-300 pb-0.5 font-medium break-words">{children}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-3 break-inside-avoid">
      <h2 className="mb-1.5 border-b border-neutral-800 pb-0.5 text-[11px] font-bold tracking-wide uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Signature({ role, name }: { role: string; name: string }) {
  return (
    <div className="break-inside-avoid text-center">
      <p className="font-medium">{role}</p>
      <div className="h-28 print:h-32" aria-hidden="true" />
      <p className="border-t border-neutral-800 pt-1 font-medium">{name}</p>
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
    <div className="min-h-screen bg-neutral-100 px-4 py-6 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/serah-terima/${h.id}`} className="text-sm text-accent-text hover:underline">← Kembali ke form</Link>
        <PrintButton />
      </div>

      {/* Tinggi minimum mengikuti area cetak A4 setelah margin halaman 15 mm. */}
      <article className="mx-auto max-w-[210mm] bg-white p-8 text-[13px] leading-relaxed text-neutral-900 shadow-sm print:flex print:min-h-[267mm] print:max-w-none print:flex-col print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-neutral-900 pb-3">
          <Image src={logo} alt="B&B Zipper" priority className="h-8 w-auto" />
          <div className="text-right">
            <h1 className="text-base font-bold tracking-wide uppercase">Form Serah Terima Perangkat IT</h1>
            <p className="text-neutral-600">
              No. {h.handover_number} · Tanggal serah terima:{" "}
              <span className="font-semibold text-neutral-900">{formatDate(h.handover_date)}</span>
            </p>
          </div>
        </header>

        <Section title="A. Data user">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5">
            <Field label="Nama">{h.user_name}</Field>
            <Field label="Jabatan">{h.user_position}</Field>
            <Field label="Divisi">{h.user_division}</Field>
            <Field label="Nomor telepon">{h.user_phone}</Field>
            <Field label="Email" className="col-span-2">{h.user_email}</Field>
          </dl>
        </Section>

        <Section title="B. Detail perangkat">
          <dl className="grid grid-cols-3 gap-x-6 gap-y-1.5">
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

        <Section title="D. Catatan">
          {/* Newline dilipat menjadi spasi agar tingginya terbatas (maks. 300 karakter = sekitar 3 baris). */}
          <p className="min-h-12 border border-neutral-400 p-2 break-words whitespace-normal">{h.notes ?? ""}</p>
        </Section>

        <section className="mt-3 break-inside-avoid border border-neutral-400 p-2.5" aria-label="Pernyataan">
          <h2 className="mb-0.5 font-semibold">Pernyataan</h2>
          <p>
            Dengan menandatangani formulir ini, saya menyatakan telah menerima perangkat sebagaimana tercantum di atas
            dan akan menjaga serta merawat perangkat tersebut dengan baik selama berada dalam penguasaan saya.
          </p>
        </section>

        <section className="mx-auto mt-4 grid max-w-[150mm] grid-cols-2 gap-16 print:mt-auto print:w-full print:pt-8" aria-label="Tanda tangan">
          <Signature role="Penerima (User)" name={h.user_name} />
          <Signature role="Petugas IT" name={personName(h.officer)} />
        </section>

        <footer className="mt-4 border-t border-neutral-300 pt-1.5 text-[10px] text-neutral-500 print:mt-6">
          Dicetak dari IT Helpdesk pada {printedAt} oleh {personName(user)}.
        </footer>
      </article>
    </div>
  );
}
