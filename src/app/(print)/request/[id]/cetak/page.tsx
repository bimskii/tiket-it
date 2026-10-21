import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import logo from "@/assets/logo-wordmark.png";
import { requireUser } from "@/lib/auth";
import { REQUEST_STATUS_LABEL, type RequestStatus } from "@/lib/constants";
import { formatDateTime, personName } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { PersonRef } from "@/lib/types";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Cetak form request" };

type PrintRequest = {
  id: string;
  request_number: string;
  requester_name: string;
  division: string;
  description: string;
  status: RequestStatus;
  created_at: string;
  completed_at: string | null;
  admin_note: string | null;
  decided_at: string | null;
  category: { name: string } | null;
  decider: PersonRef;
};

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9.5rem_1fr] gap-x-3 py-1.5">
      <dt className="text-neutral-600">{label}</dt>
      <dd className="font-medium break-words">{children}</dd>
    </div>
  );
}

function Signature({ role, name, hint }: { role: string; name?: string; hint?: string }) {
  return (
    <div className="break-inside-avoid text-center">
      <p className="font-medium">{role}</p>
      {hint && <p className="text-xs text-neutral-600">{hint}</p>}
      <div className="h-24" aria-hidden="true" />
      <p className="border-t border-neutral-800 pt-1 font-medium">{name ? name : "\u00a0"}</p>
      <p className="mt-2 text-xs text-neutral-600">Tanggal: ..........................</p>
    </div>
  );
}

export default async function PrintRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const user = await requireUser();
  const supabase = await createClient();

  const [reqRes, filesRes] = await Promise.all([
    supabase
      .from("requests")
      .select(
        "id, request_number, requester_name, division, description, status, created_at, completed_at, admin_note, decided_at, category:request_categories(name), decider:profiles!requests_decided_by_fkey(full_name, email)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase.from("request_attachments").select("id, file_name").eq("request_id", id).order("created_at"),
  ]);
  // RLS: request milik orang lain (bagi non-admin) tidak ikut terbaca -> 404.
  if (reqRes.error) throw new Error(`Gagal memuat request: ${reqRes.error.message}`);
  if (!reqRes.data) notFound();
  if (filesRes.error) throw new Error(`Gagal memuat lampiran: ${filesRes.error.message}`);

  const req = reqRes.data as unknown as PrintRequest;
  // Form hanya dapat dicetak setelah request diterima.
  if (req.status !== "diterima" && req.status !== "selesai") redirect(`/request/${id}`);

  const files = filesRes.data ?? [];
  const printedAt = formatDateTime(new Date().toISOString());

  return (
    <div className="min-h-screen bg-neutral-100 px-4 py-6 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/request/${req.id}`} className="text-sm text-accent-text hover:underline">← Kembali ke request</Link>
        <PrintButton />
      </div>

      <article className="mx-auto max-w-[210mm] bg-white p-10 text-[13px] leading-relaxed text-neutral-900 shadow-sm print:max-w-none print:p-0 print:shadow-none">
        <header className="flex items-start justify-between gap-6 border-b-2 border-neutral-900 pb-4">
          <Image src={logo} alt="B&B Zipper" priority className="h-9 w-auto" />
          <div className="text-right">
            <h1 className="text-lg font-bold tracking-wide uppercase">Formulir Request Perangkat</h1>
            <p className="text-neutral-600">IT Helpdesk</p>
          </div>
        </header>

        <dl className="mt-4 divide-y divide-neutral-200 border-b border-neutral-200">
          <Row label="No. request">{req.request_number}</Row>
          <Row label="Tanggal pengajuan">{formatDateTime(req.created_at)}</Row>
          <Row label="Nama pemohon">{req.requester_name}</Row>
          <Row label="Divisi">{req.division}</Row>
          <Row label="Kategori permintaan">{req.category?.name ?? "—"}</Row>
          <Row label="Status">{REQUEST_STATUS_LABEL[req.status]}</Row>
          {req.decided_at && (
            <Row label="Diterima oleh">
              {personName(req.decider)} · {formatDateTime(req.decided_at)}
            </Row>
          )}
          {req.completed_at && <Row label="Selesai pada">{formatDateTime(req.completed_at)}</Row>}
        </dl>

        <section className="mt-5 break-inside-avoid">
          <h2 className="mb-1 font-semibold">Deskripsi permintaan</h2>
          <p className="min-h-24 border border-neutral-400 p-3 break-words whitespace-pre-wrap">{req.description}</p>
        </section>

        {req.admin_note && (
          <section className="mt-4 break-inside-avoid">
            <h2 className="mb-1 font-semibold">Catatan admin</h2>
            <p className="border border-neutral-400 p-3 break-words whitespace-pre-wrap">{req.admin_note}</p>
          </section>
        )}

        {files.length > 0 && (
          <section className="mt-4 break-inside-avoid">
            <h2 className="mb-1 font-semibold">Lampiran foto ({files.length})</h2>
            <ul className="list-inside list-disc text-neutral-700">
              {files.map((f) => <li key={f.id} className="break-all">{f.file_name}</li>)}
            </ul>
          </section>
        )}

        <section className="mt-8 grid grid-cols-3 gap-6" aria-label="Tanda tangan">
          <Signature role="Pemohon" name={req.requester_name} />
          <Signature role="Atasan / Kepala Divisi" hint="Mengetahui" />
          <Signature role="Admin IT" name={personName(req.decider)} hint="Menyetujui" />
        </section>

        <footer className="mt-8 border-t border-neutral-300 pt-2 text-[11px] text-neutral-500">
          Dicetak dari IT Helpdesk pada {printedAt} oleh {personName(user)}.
        </footer>
      </article>
    </div>
  );
}
