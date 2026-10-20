import Image from "next/image";
import Link from "next/link";
import { logoutAction } from "@/app/login/actions";
import { Nav } from "@/components/nav";
import { ProfileBanner } from "@/components/profile-banner";
import logo from "@/assets/logo-wordmark.png";
import { requireUser } from "@/lib/auth";
import { personName } from "@/lib/format";
import { isProfileComplete } from "@/lib/profile";
import { getUnread } from "@/lib/unread";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const unread = await getUnread();
  return (
    <div className="min-h-screen">
      <header className="border-t-4 border-t-accent border-b border-line bg-panel">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="B&B Zipper, ke beranda">
              <Image src={logo} alt="B&B Zipper" priority className="h-6 w-auto" />
            </Link>
            <span className="border-l border-line pl-3 text-sm font-semibold">IT Helpdesk</span>
          </div>
          <Nav isAdmin={user.role === "admin"} unread={{ own: unread.own, other: unread.other }} />
          <div className="ml-auto flex items-center gap-3 text-sm">
            <Link href="/profil" className="max-w-40 truncate text-ink hover:underline" aria-label={`Profil: ${personName(user)}`}>
              {personName(user)}
            </Link>
            <form action={logoutAction}>
              <button type="submit" className="btn btn-secondary">Keluar</button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        {!isProfileComplete(user) && <ProfileBanner />}
        {children}
      </main>
    </div>
  );
}
