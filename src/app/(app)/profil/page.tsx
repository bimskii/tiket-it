import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Profil</h1>
        <p className="mt-1 text-sm text-muted">
          {user.role === "admin"
            ? "Nama dan nomor telepon Anda dapat dilihat karyawan sebagai kontak teknisi."
            : "Isi data Anda agar tim IT dapat menghubungi Anda. Nama dan divisi otomatis terisi saat Anda mengirim request."}
        </p>
      </div>
      <ProfileForm profile={user} />
    </div>
  );
}
