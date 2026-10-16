import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { RefreshButton } from "@/components/refresh-button";
import { TicketList } from "@/components/ticket-list";
import { requireUser } from "@/lib/auth";
import { getUnread } from "@/lib/unread";
import { createClient } from "@/lib/supabase/server";
import type { TicketRow } from "@/lib/types";

export const metadata: Metadata = { title: "Tiket saya" };

const LIMIT = 100;

export default async function MyTicketsPage() {
  const user = await requireUser();
  const supabase = await createClient();
  const unread = await getUnread();
  // Filter eksplisit: admin juga hanya melihat tiket buatannya sendiri di halaman ini.
  const { data, error } = await supabase
    .from("tickets")
    .select(
      "id, ticket_number, title, status, priority, created_at, updated_at, category:categories(name), creator:profiles!tickets_created_by_fkey(full_name, email), assignee:profiles!tickets_assigned_to_fkey(full_name, email)",
    )
    .eq("created_by", user.id)
    .order("created_at", { ascending: false })
    .limit(LIMIT);
  if (error) throw new Error(`Gagal memuat tiket: ${error.message}`);
  const tickets = (data ?? []) as unknown as TicketRow[];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Tiket saya</h1>
        <div className="flex items-center gap-2">
          <RefreshButton />
          <Link href="/tiket/baru" className="btn btn-primary">Buat tiket</Link>
        </div>
      </div>
      {tickets.length === 0 ? (
        <EmptyState
          title="Anda belum punya tiket"
          hint="Ada kendala dengan perangkat, jaringan, atau akun? Buat tiket dan tim IT akan menindaklanjutinya."
          action={<Link href="/tiket/baru" className="btn btn-primary">Buat tiket pertama</Link>}
        />
      ) : (
        <>
          <TicketList tickets={tickets} showAssignee unreadIds={unread.ids} />
          {tickets.length === LIMIT && (
            <p className="text-sm text-muted">Menampilkan {LIMIT} tiket terbaru.</p>
          )}
        </>
      )}
    </div>
  );
}
