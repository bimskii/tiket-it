import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { Timeline } from "@/components/timeline";
import { requireUser } from "@/lib/auth";
import { ATTACHMENT_BUCKET } from "@/lib/constants";
import { formatBytes, formatDateTime, personName } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { AttachmentRow, CommentRow, EventRow, TicketDetail } from "@/lib/types";
import { UnreadSync } from "@/components/unread-sync";
import { AddAttachment } from "./add-attachment";
import { AdminPanel } from "./admin-panel";
import { CommentForm } from "./comment-form";

export const metadata: Metadata = { title: "Detail tiket" };

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();

  const user = await requireUser();
  const supabase = await createClient();
  const isAdmin = user.role === "admin";

  // Tandai dibaca SEBELUM memuat percakapan: balasan yang masuk sesudahnya tetap tampil sebagai baru.
  // Best-effort: hasilnya sengaja diabaikan (gagal / tiket bukan milik pengguna tidak boleh memblokir halaman).
  await supabase.rpc("mark_ticket_read", { p_ticket: id });

  const [ticketRes, commentsRes, eventsRes, attachmentsRes, adminsRes] = await Promise.all([
    supabase
      .from("tickets")
      .select(
        "id, ticket_number, title, description, status, priority, created_at, updated_at, created_by, assigned_to, category:categories(name), creator:profiles!tickets_created_by_fkey(full_name, email), assignee:profiles!tickets_assigned_to_fkey(full_name, email)",
      )
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("ticket_comments")
      .select("id, body, created_at, author:profiles!ticket_comments_author_id_fkey(full_name, email, role)")
      .eq("ticket_id", id)
      .order("created_at"),
    supabase
      .from("ticket_events")
      .select("id, kind, from_value, to_value, created_at, actor:profiles!ticket_events_actor_id_fkey(full_name, email)")
      .eq("ticket_id", id)
      .order("created_at"),
    supabase
      .from("ticket_attachments")
      .select("id, storage_path, file_name, size_bytes, created_at, uploader:profiles!ticket_attachments_uploader_id_fkey(full_name, email)")
      .eq("ticket_id", id)
      .order("created_at"),
    isAdmin
      ? supabase.from("profiles").select("id, full_name, email").eq("role", "admin").order("full_name")
      : Promise.resolve({ data: [], error: null }),
  ]);

  // RLS mengembalikan null untuk tiket yang bukan milik pengguna (dan bukan admin) -> 404.
  if (ticketRes.error) throw new Error(`Gagal memuat tiket: ${ticketRes.error.message}`);
  if (!ticketRes.data) notFound();
  for (const r of [commentsRes, eventsRes, attachmentsRes, adminsRes]) {
    if (r.error) throw new Error(`Gagal memuat data tiket: ${r.error.message}`);
  }

  const ticket = ticketRes.data as unknown as TicketDetail;
  const comments = (commentsRes.data ?? []) as unknown as CommentRow[];
  const events = (eventsRes.data ?? []) as unknown as EventRow[];
  const attachments = (attachmentsRes.data ?? []) as unknown as AttachmentRow[];
  const admins = ((adminsRes.data ?? []) as { id: string; full_name: string | null; email: string }[]).map((a) => ({
    id: a.id,
    name: personName(a),
  }));

  // Tautan unduhan bertanda tangan, berlaku 10 menit, dibuat dengan sesi pengguna (kebijakan storage tetap berlaku).
  const urlByPath = new Map<string, string>();
  if (attachments.length > 0) {
    const { data: signed } = await supabase.storage
      .from(ATTACHMENT_BUCKET)
      .createSignedUrls(attachments.map((a) => a.storage_path), 600, { download: true });
    for (const s of signed ?? []) if (s.path && s.signedUrl) urlByPath.set(s.path, s.signedUrl);
  }

  const isOwner = ticket.created_by === user.id;
  const canWrite = isAdmin || (isOwner && ticket.status !== "ditutup");

  return (
    <div className="space-y-5">
      <UnreadSync key={ticket.id} ticketId={ticket.id} />
      <Link href={isAdmin && !isOwner ? "/dashboard" : "/tiket"} className="text-sm text-accent-text hover:underline">
        ← Kembali
      </Link>

      <div className="grid gap-6 md:grid-cols-[1fr_16rem]">
        <div className="min-w-0 space-y-6">
          <header className="space-y-3">
            <p className="text-sm text-muted">{ticket.ticket_number}</p>
            <h1 className="text-xl font-semibold break-words">{ticket.title}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted">Pemohon</dt><dd>{personName(ticket.creator)}</dd>
              <dt className="text-muted">Kategori</dt><dd>{ticket.category?.name ?? "—"}</dd>
              <dt className="text-muted">Teknisi</dt>
              <dd>{ticket.assignee ? personName(ticket.assignee) : <span className="text-muted">Belum ditugaskan</span>}</dd>
              <dt className="text-muted">Dibuat</dt><dd>{formatDateTime(ticket.created_at)}</dd>
              <dt className="text-muted">Diperbarui</dt><dd>{formatDateTime(ticket.updated_at)}</dd>
            </dl>
          </header>

          <section aria-labelledby="desc-h" className="panel p-4">
            <h2 id="desc-h" className="mb-2 text-sm font-semibold">Deskripsi</h2>
            <p className="text-sm leading-relaxed break-words whitespace-pre-wrap">{ticket.description}</p>
          </section>

          <section aria-labelledby="att-h" className="panel p-4">
            <h2 id="att-h" className="mb-2 text-sm font-semibold">Lampiran</h2>
            {attachments.length === 0 ? (
              <p className="text-sm text-muted">Belum ada lampiran.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {attachments.map((a) => {
                  const href = urlByPath.get(a.storage_path);
                  return (
                    <li key={a.id} className="flex flex-wrap items-baseline gap-x-2">
                      {href ? (
                        <a href={href} className="font-medium text-accent-text hover:underline break-all">{a.file_name}</a>
                      ) : (
                        <span className="break-all">{a.file_name}</span>
                      )}
                      <span className="text-xs text-muted">
                        {formatBytes(a.size_bytes)} · {personName(a.uploader)}, {formatDateTime(a.created_at)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
            {canWrite && <AddAttachment ticketId={ticket.id} userId={user.id} />}
          </section>

          <section aria-labelledby="hist-h" className="space-y-3">
            <h2 id="hist-h" className="text-sm font-semibold">Percakapan dan riwayat</h2>
            <Timeline comments={comments} events={events} />
          </section>

          {canWrite ? (
            <CommentForm ticketId={ticket.id} />
          ) : (
            <p className="panel p-4 text-sm text-muted">
              Tiket ini sudah ditutup sehingga tidak dapat dibalas lagi. Jika kendalanya muncul kembali, buat tiket baru.
            </p>
          )}
        </div>

        {isAdmin && (
          <AdminPanel
            ticketId={ticket.id}
            status={ticket.status}
            assignedTo={ticket.assigned_to}
            currentUserId={user.id}
            admins={admins}
          />
        )}
      </div>
    </div>
  );
}
