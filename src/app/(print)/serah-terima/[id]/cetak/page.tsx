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
function Box({ checked, label }: { checked: boolean; label: string }) {
  return (
    <span className="mr-5 inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className="inline-flex size-4 items-center justify-center border border-neutral-800" aria-hidden="true">
        {checked && (
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 8.5l3.2 3.2L13 4.5" />
          </svg>
        )}
      </span>
      <span>{label}</span>
      <span className="sr-only">{checked ? "(dipilih)" : "(tidak dipilih)"}</span>
    </span>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-x-3 py-1.5">
      <dt className="text-neutral-600">{label}</dt>
      <dd className="font-medium break-words">{children}</dd>
    </div>
  );
}

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-5 mb-1 border-b border-neutral-800 pb-1 text-[13px] font-bold tracking-wide uppercase">{children}</h2>;
}

function Signature({ role, name }: { role: string; name: string }) {
  return (
    <div className="break-inside-avoid text-center">
      <p className="font-medium">{role}</p>
      <div className="h-24" aria-hidden="true" />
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
      "id, handover_number, user_name, user_position, user_division, user_phone, user_email, device_type, device_brand, device_model, condition, accessories, ticket_number, purpose, purpose_other, handover_date, officer:profiles!handovers_created_by_fkey(full_name, email)",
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

      <article className="mx-auto max-w-[210mm] bg-white p-10 text-[13px] leading-relaxed text-neutral-900 shadow-sm print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-neutral-900 pb-4">
          <Image src={logo} alt="B&B Zipper" priority className="h-9 w-auto" />
          <div className="text-right">
            <h1 className="text-lg font-bold tracking-wide uppercase">Form Serah Terima Perangkat IT</h1>
            <p className="text-neutral-600">No. {h.handover_number}</p>
          </div>
        </header>

        <dl className="mt-3">
          <Row label="Tanggal serah terima">{formatDate(h.handover_date)}</Row>
        </dl>

        <Heading>A. Data user</Heading>
        <dl className="divide-y divide-neutral-200">
          <Row label="Nama">{h.user_name}</Row>
          <Row label="Jabatan">{h.user_position}</Row>
          <Row label="Divisi">{h.user_division}</Row>
          <Row label="Nomor telepon">{h.user_phone}</Row>
          <Row label="Email">{h.user_email}</Row>
        </dl>

        <Heading>B. Detail perangkat</Heading>
        <dl className="divide-y divide-neutral-200">
          <Row label="Jenis perangkat">{h.device_type}</Row>
          <Row label="Merk">{h.device_brand}</Row>
          <Row label="Model">{h.device_model}</Row>
          <Row label="Kondisi">
            {HANDOVER_CONDITIONS.map((c) => <Box key={c} checked={h.condition === c} label={HANDOVER_CONDITION_LABEL[c]} />)}
          </Row>
          <Row label="Kelengkapan">
            {HANDOVER_ACCESSORIES.map((a) => <Box key={a} checked={h.accessories.includes(a)} label={HANDOVER_ACCESSORY_LABEL[a]} />)}
          </Row>
          <Row label="Nomor tiket">{h.ticket_number || "—"}</Row>
        </dl>

        <Heading>C. Tujuan serah terima</Heading>
        <p className="py-1.5">
          {HANDOVER_PURPOSES.map((p) => (
            <Box
              key={p}
              checked={h.purpose === p}
              label={p === "lainnya" && h.purpose === "lainnya" && h.purpose_other ? `Lainnya: ${h.purpose_other}` : HANDOVER_PURPOSE_LABEL[p]}
            />
          ))}
        </p>

        <section className="mt-5 break-inside-avoid border border-neutral-400 p-3" aria-label="Pernyataan">
          <h2 className="mb-1 font-semibold">Pernyataan</h2>
          <p>
            Dengan menandatangani formulir ini, saya menyatakan telah menerima perangkat sebagaimana tercantum di atas
            dan akan menjaga serta merawat perangkat tersebut dengan baik selama berada dalam penguasaan saya.
          </p>
        </section>

        <section className="mx-auto mt-6 grid max-w-[150mm] grid-cols-2 gap-16" aria-label="Tanda tangan">
          <Signature role="Penerima (User)" name={h.user_name} />
          <Signature role="Petugas IT" name={personName(h.officer)} />
        </section>

        <footer className="mt-8 border-t border-neutral-300 pt-2 text-[11px] text-neutral-500">
          Dicetak dari IT Helpdesk pada {printedAt} oleh {personName(user)}.
        </footer>
      </article>
    </div>
  );
}
