import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { AppShell } from "@/components/layout/app-shell";

export const metadata: Metadata = {
  title: "Artha Rent — Sistem Manajemen Rental 10 Kendaraan",
  description:
    "Aplikasi manajemen operasional harian armada 10 kendaraan, anti double-booking timeline, CRM pelanggan WhatsApp, invoice perjanjian sewa, dan laporan arus kas Artha Rent.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className="font-sans">
        <ThemeProvider>
          <AppShell>{children}</AppShell>
        </ThemeProvider>
      </body>
    </html>
  );
}
