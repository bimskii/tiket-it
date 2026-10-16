import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "IT Helpdesk", template: "%s · IT Helpdesk" },
  description: "Sistem tiket bantuan IT internal.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className="font-sans">{children}</body>
    </html>
  );
}
