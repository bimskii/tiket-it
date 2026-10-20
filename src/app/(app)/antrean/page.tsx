import { redirect } from "next/navigation";

// Antrean kini menjadi tab "Tiket" di Dashboard. Halaman ini hanya menjaga bookmark lama.
export default function QueueRedirect() {
  redirect("/dashboard");
}
