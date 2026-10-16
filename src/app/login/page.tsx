import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import logo from "@/assets/logo-full.png";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="panel w-full max-w-sm border-t-4 border-t-accent p-6">
        <Image src={logo} alt="B&B Zipper, Quality You Can Trust" priority className="mx-auto mb-5 h-auto w-48" />
        <h1 className="text-xl font-semibold">IT Helpdesk</h1>
        <p className="mt-1 mb-6 text-sm text-muted">Masuk dengan akun kantor Anda untuk membuat atau memantau tiket.</p>
        <LoginForm />
        <p className="mt-6 text-xs text-muted">
          Belum punya akun atau lupa kata sandi? Hubungi tim IT.
        </p>
      </div>
    </main>
  );
}
