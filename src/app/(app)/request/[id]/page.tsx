import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { RequestStatusBadge } from "@/components/badges";
import { requireUser } from "@/lib/auth";
import { REQUEST_BUCKET } from "@/lib/constants";
import { formatBytes, formatDateTime, personName } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { RequestDetail, RequestPhotoRow } from "@/lib/types";
import { AddRequestPhoto } from "./add-photo";
import { RequestNoteForm } from "./note-form";
import { RequestStatusPanel } from "./status-panel";

export const metadata: Metadata = { title: "Detail request" };

export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const user = await requireUser();
  const supabase = await createClient();
  const isAdmin = user.role === "admin";

  const [reqRes, photoRes] = await Promise.all([
    supabase
      .from("requests")
      .select(
        "id, request_number, requester_name, division, description, status, created_by, created_at, updated_at, completed_at, admin_note, admin_note_at, category:request_categories(name), creator:profiles!requests_created_by_fkey(full_name, email), note_author:profiles!requests_admin_note_by_fkey(full_name, email), decided_at, decider:profiles!requests_decided_by_fkey(full_name, email)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("request_attachments")
      .select("id, storage_path, file_name, size_bytes, created_at, uploader:profiles!request_attachments_uploader_id_fkey(full_name, email)")
      .eq("request_id", id)
      .order("created_at"),
  ]);

  // RLS mengembalikan null untuk request milik orang lain (bagi non-admin) -> 404.
  if (reqRes.error) throw new Error(`Gagal memuat request: ${reqRes.error.message}`);
  if (!reqRes.data) notFound();
  if (photoRes.error) throw new Error(`Gagal memuat foto: ${photoRes.error.message}`);

  const request = reqRes.data as unknown as RequestDetail;
  const photos = (photoRes.data ?? []) as unknown as RequestPhotoRow[];

  // Tautan foto bertanda tangan, berlaku 10 menit, dibuat dengan sesi pengguna (kebijakan storage tetap berlaku).
  const urlByPath = new Map<string, string>();
  if (photos.length > 0) {
    const { data: signed } = await supabase.storage
      .from(REQUEST_BUCKET)
      .createSignedUrls(photos.map((p) => p.storage_path), 600);
    for (const s of signed ?? []) if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
  }

  const canAddPhoto = isAdmin || (request.created_by === user.id && (request.status === "menunggu" || request.status === "diterima"));

  return (
    <div className="space-y-5">
      <Link href={isAdmin ? "/dashboard?tab=request" : "/request"} className="text-sm text-accent-text hover:underline">← Kembali</Link>

      <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
        <div className="min-w-0 space-y-6">
          <header className="space-y-3">
            <p className="text-sm text-muted">{request.request_number}</p>
            <h1 className="text-xl font-semibold">{request.category?.name ?? "Request perangkat"}</h1>
            <RequestStatusBadge status={request.status} />
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">Nama</dt><dd>{request.requester_name}</dd>
              <dt className="text-muted">Divisi</dt><dd>{request.division}</dd>
              <dt className="text-muted">Akun pengaju</dt><dd className="break-all">{request.creator?.email ?? "—"}</dd>
              <dt className="text-muted">Diajukan</dt><dd>{formatDateTime(request.created_at)}</dd>
              {request.decided_at && (
                <>
                  <dt className="text-muted">Keputusan</dt>
                  <dd>
                    {request.status === "ditolak" ? "Ditolak" : "Diterima"} oleh {personName(request.decider)} · {formatDateTime(request.decided_at)}
                  </dd>
                </>
              )}
              {request.completed_at && (<><dt className="text-muted">Selesai pada</dt><dd>{formatDateTime(request.completed_at)}</dd></>)}
            </dl>
            {request.status === "diterima" || request.status === "selesai" ? (
              <Link href={`/request/${request.id}/cetak`} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
                Cetak form
              </Link>
            ) : request.status === "menunggu" ? (
              <p className="text-sm text-muted">Form dapat dicetak setelah request diterima admin.</p>
            ) : null}
          </header>

          <section aria-labelledby="desc-h" className="panel p-4">
            <h2 id="desc-h" className="mb-2 text-sm font-semibold">Deskripsi</h2>
            <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{request.description}</p>
          </section>

          <section aria-labelledby="note-h" className="panel p-4">
            <h2 id="note-h" className="mb-2 text-sm font-semibold">
              {request.status === "ditolak" ? "Alasan penolakan" : "Catatan admin"}
            </h2>
            {request.admin_note && request.admin_note_at && (
              <p className="mb-2 text-xs text-muted">
                Ditulis oleh {personName(request.note_author)} · {formatDateTime(request.admin_note_at)}
              </p>
            )}
            {isAdmin ? (
              <RequestNoteForm requestId={request.id} note={request.admin_note ?? ""} />
            ) : request.admin_note ? (
              <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{request.admin_note}</p>
            ) : (
              <p className="text-sm text-muted">Belum ada catatan dari admin.</p>
            )}
          </section>

          <section aria-labelledby="photo-h" className="panel p-4">
            <h2 id="photo-h" className="mb-3 text-sm font-semibold">Foto</h2>
            {photos.length === 0 ? (
              <p className="text-sm text-muted">Belum ada foto.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p) => {
                  const href = urlByPath.get(p.storage_path);
                  return (
                    <li key={p.id} className="min-w-0">
                      {href ? (
                        <a href={href} target="_blank" rel="noopener noreferrer" aria-label={`Buka foto ${p.file_name}`}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={href} alt={`Foto: ${p.file_name}`} loading="lazy" className="h-32 w-full rounded border border-line object-cover" />
                        </a>
                      ) : (
                        <div className="flex h-32 items-center justify-center rounded border border-line text-xs text-muted">Tidak dapat dimuat</div>
                      )}
                      <p className="mt-1 truncate text-xs text-muted" title={p.file_name}>
                        {p.file_name} · {formatBytes(p.size_bytes)}
                      </p>
                      <p className="truncate text-xs text-muted">{personName(p.uploader)}</p>
                    </li>
                  );
                })}
              </ul>
            )}
            {canAddPhoto && <AddRequestPhoto requestId={request.id} userId={user.id} />}
          </section>
        </div>

        {isAdmin && <RequestStatusPanel requestId={request.id} status={request.status} />}
      </div>
    </div>
  );
}
