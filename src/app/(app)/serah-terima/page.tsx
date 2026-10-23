import { redirect } from "next/navigation";

// Daftar form serah terima ada di tab "Serah terima" pada Dashboard.
export default function HandoverIndex() {
  redirect("/dashboard?tab=serah-terima");
}
