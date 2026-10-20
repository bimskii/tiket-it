import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/constants";
import { personName } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";
import { RoleForm } from "./role-form";

export const metadata: Metadata = { title: "Pengguna" };

const empty = <span className="text-muted">Belum diisi</span>;

export default async function UsersPage() {
  const admin = await requireAdmin();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, phone, division")
    .order("role")
    .order("email");
  if (error) throw new Error(`Gagal memuat pengguna: ${error.message}`);
  const users = (data ?? []) as Profile[];

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold">Pengguna</h2>
      <p className="max-w-2xl text-sm text-muted">
        Akun baru dibuat di Supabase (Authentication, Users) dan otomatis berperan Karyawan. Nama, nomor HP, dan divisi diisi sendiri oleh pengguna di menu Profil. Di sini Anda menaikkan atau menurunkan peran.
      </p>
      <div className="panel overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line text-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Nama</th>
              <th scope="col" className="px-4 py-3 font-medium">Email</th>
              <th scope="col" className="px-4 py-3 font-medium">No. HP</th>
              <th scope="col" className="px-4 py-3 font-medium">Divisi</th>
              <th scope="col" className="px-4 py-3 font-medium">Peran</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-3">{u.full_name?.trim() || empty}</td>
                <td className="px-4 py-3 break-all text-muted">{u.email}</td>
                <td className="px-4 py-3 whitespace-nowrap">{u.phone || empty}</td>
                <td className="px-4 py-3">{u.role === "admin" ? "IT" : u.division?.trim() || empty}</td>
                <td className="px-4 py-3">
                  {u.id === admin.id ? (
                    <span>{ROLE_LABEL[u.role]} <span className="text-muted">(akun Anda)</span></span>
                  ) : (
                    <RoleForm userId={u.id} role={u.role} name={personName(u)} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
