import type { Metadata } from "next";
import Link from "next/link";
import { RefreshButton } from "@/components/refresh-button";
import { requireAdmin } from "@/lib/auth";
import { ACTIVE_STATUSES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { getUnread } from "@/lib/unread";
import { HandoverList } from "./handover-list";
import { dashHref, type DashTab } from "./href";
import { RequestQueue } from "./request-queue";
import { TicketQueue } from "./ticket-queue";

export const metadata: Metadata = { title: "Dashboard" };

type Param = string | string[] | undefined;
const one = (v: Param) => (Array.isArray(v) ? v[0] : v);

function Card({ label, value, href }: { label: string; value: number; href?: string }) {
  const body = (
    <>
      <span className="block text-2xl font-semibold">{value}</span>
      <span className="text-sm text-muted">{label}</span>
    </>
  );
  return href ? (
    <Link href={href} className="panel block p-4 hover:border-accent hover:bg-accent-soft/40">{body}</Link>
  ) : (
    <div className="panel p-4">{body}</div>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, Param>> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const tabParam = one(sp.tab);
  const tab: DashTab = tabParam === "request" || tabParam === "serah-terima" ? tabParam : "tiket";

  const supabase = await createClient();
  const unread = await getUnread();
  const head = { count: "exact" as const, head: true };
  const [active, unassigned, pending] = await Promise.all([
    supabase.from("tickets").select("id", head).in("status", ACTIVE_STATUSES),
    supabase.from("tickets").select("id", head).in("status", ACTIVE_STATUSES).is("assigned_to", null),
    supabase.from("requests").select("id", head).eq("status", "menunggu"),
  ]);
  for (const r of [active, unassigned, pending]) if (r.error) throw new Error(`Gagal memuat ringkasan: ${r.error.message}`);
  const activeCount = active.count ?? 0;
  const pendingCount = pending.count ?? 0;

  const tabs: { key: DashTab; label: string; n?: number }[] = [
    { key: "tiket", label: "Tiket", n: activeCount },
    { key: "request", label: "Request", n: pendingCount },
    { key: "serah-terima", label: "Serah terima" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Dashboard</h1>
        <RefreshButton />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card label="Tiket aktif" value={activeCount} href={dashHref({})} />
        <Card label="Belum ditugaskan" value={unassigned.count ?? 0} href={dashHref({ f: "belum" })} />
        <Card label="Tiket dengan balasan baru" value={unread.other} />
        <Card label="Request menunggu keputusan" value={pendingCount} href={dashHref({ tab: "request" })} />
      </div>

      <nav aria-label="Bagian dashboard" className="flex gap-1 border-b border-line">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={dashHref({ tab: t.key })}
            aria-current={tab === t.key ? "page" : undefined}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2 text-sm ${
              tab === t.key ? "border-accent font-medium" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
            {t.n !== undefined && <span className="rounded-full bg-canvas px-2 text-xs leading-5">{t.n}</span>}
          </Link>
        ))}
      </nav>

      {tab === "tiket" && <TicketQueue admin={admin} f={one(sp.f)} urut={one(sp.urut)} arah={one(sp.arah)} />}
      {tab === "request" && <RequestQueue rf={one(sp.rf)} />}
      {tab === "serah-terima" && <HandoverList />}
    </div>
  );
}
