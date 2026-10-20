import { requireAdmin } from "@/lib/auth";
import { SettingsTabs } from "./settings-tabs";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Pengaturan</h1>
      <SettingsTabs />
      {children}
    </div>
  );
}
