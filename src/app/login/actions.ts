"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, toFieldErrors, type FormState } from "@/lib/validation";

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  const email = String(formData.get("email") ?? "");
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error), values: { email } };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    // Pesan sengaja generik agar tidak membocorkan apakah email terdaftar.
    const network = error.status === undefined || error.status >= 500;
    return {
      message: network
        ? "Tidak dapat terhubung ke layanan masuk. Coba lagi sebentar lagi."
        : "Email atau kata sandi salah.",
      values: { email },
    };
  }
  redirect("/");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
