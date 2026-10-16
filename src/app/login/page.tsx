import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="panel w-full max-w-sm p-6">
        <h1 className="text-xl font-semibold">Tiket IT</h1>
        <p className="mt-1 mb-6 text-sm text-muted">Masuk dengan akun kantor Anda untuk membuat atau memantau tiket.</p>
        <LoginForm />
        <p className="mt-6 text-xs text-muted">
          Belum punya akun atau lupa kata sandi? Hubungi tim IT.
        </p>
      </div>
    </main>
  );
}
