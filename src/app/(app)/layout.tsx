import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/app/login/actions";
import { Nav } from "@/components/nav";
import logo from "@/assets/logo-wordmark.png";
import { requireUser } from "@/lib/auth";
import { personName } from "@/lib/format";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="min-h-screen">
      <header className="border-t-4 border-t-accent border-b border-line bg-panel">
        <div className="flex items-center gap-3">
  <Link href="/" aria-label="B&B Zipper, ke beranda">
    <Image src={logo} alt="B&B Zipper" priority className="h-6 w-auto" />
  </Link>
  <span className="border-l border-line pl-3 text-sm font-semibold">Tiket IT</span>
</div>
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
