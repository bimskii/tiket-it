import Link from "next/link";
import { logoutAction } from "@/app/login/actions";
import { Nav } from "@/components/nav";
import { requireUser } from "@/lib/auth";
import { personName } from "@/lib/format";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-panel">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link href="/" className="text-base font-semibold">Tiket IT</Link>
          <Nav isAdmin={user.role === "admin"} />
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-muted">{personName(user)}</span>
            <form action={logoutAction}>
              <button type="submit" className="btn btn-secondary">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
