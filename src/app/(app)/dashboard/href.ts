export type DashTab = "tiket" | "request" | "serah-terima";

type DashParams = { tab?: DashTab; f?: string; urut?: string | null; arah?: string; rf?: string };

/** Membangun URL dashboard. Nilai bawaan tidak dimasukkan agar URL tetap pendek. */
export function dashHref(p: DashParams): string {
  const sp = new URLSearchParams();
  if (p.tab && p.tab !== "tiket") sp.set("tab", p.tab);
  if (p.f && p.f !== "aktif") sp.set("f", p.f);
  if (p.urut) {
    sp.set("urut", p.urut);
    sp.set("arah", p.arah ?? "desc");
  }
  if (p.rf && p.rf !== "menunggu") sp.set("rf", p.rf);
  const qs = sp.toString();
  return qs ? `/dashboard?${qs}` : "/dashboard";
}
