"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Car,
  CalendarRange,
  LayoutDashboard,
  Menu,
  PlusCircle,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";

const navItems = [
  {
    href: "/",
    label: "Dashboard Ringkasan",
    shortLabel: "Dashboard",
    icon: LayoutDashboard,
  },
  {
    href: "/vehicles",
    label: "Manajemen Armada",
    shortLabel: "Armada",
    icon: Car,
  },
  {
    href: "/bookings",
    label: "Booking & Sewa",
    shortLabel: "Booking",
    icon: CalendarRange,
  },
  {
    href: "/customers",
    label: "Database Pelanggan",
    shortLabel: "Pelanggan",
    icon: Users,
  },
  {
    href: "/finance",
    label: "Laporan Keuangan",
    shortLabel: "Keuangan",
    icon: Wallet,
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  // Clean print-only layout for invoice & rental contract page
  if (pathname?.includes("/print")) {
    return <div className="min-h-screen bg-background">{children}</div>;
  }

  const todayFormatted = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname?.startsWith(href);
  };

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-border bg-card z-30 no-print w-64">
        <div className="flex items-center gap-3 px-5 h-16 border-b border-border">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white shadow-md">
            <Car className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight">
                Artha Rent
              </span>
              <span className="rounded-md bg-blue-600/10 px-1.5 py-0.5 text-[10px] font-bold text-blue-600 dark:text-blue-400">
                PRO
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Manajemen 10 Unit Kendaraan
            </p>
          </div>
        </div>

        <div className="p-4">
          <Link href="/bookings?new=1" className="block">
            <Button className="w-full justify-center shadow-sm" size="md">
              <PlusCircle className="h-4 w-4" />
              Booking Sewa Baru
            </Button>
          </Link>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Menu Operasional
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                  active
                    ? "bg-blue-600 text-white shadow-sm dark:bg-blue-500"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="rounded-xl bg-muted/70 p-3.5 text-xs space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              <span>Kapasitas Terkendali</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              Sistem mengunci batas maksimal <strong>10 armada aktif</strong>{" "}
              & proteksi anti-bentrok jadwal otomatis.
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="fixed inset-y-0 left-0 w-72 bg-card border-r border-border p-5 flex flex-col z-50 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
                  <Car className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-sm">Artha Rent</p>
                  <p className="text-[11px] text-muted-foreground">
                    10 Fleet Operations
                  </p>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-4">
              <Link
                href="/bookings?new=1"
                onClick={() => setMobileMenuOpen(false)}
              >
                <Button className="w-full">
                  <PlusCircle className="h-4 w-4" />
                  Booking Sewa Baru
                </Button>
              </Link>
            </div>

            <nav className="flex-1 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                      active
                        ? "bg-blue-600 text-white"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:pl-64 min-w-0">
        <header className="sticky top-0 z-20 h-16 border-b border-border bg-card/85 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-xl border border-border p-2 text-foreground hover:bg-accent"
              aria-label="Buka navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-sm font-bold lg:hidden">Artha Rent</p>
              <p className="text-xs text-muted-foreground hidden sm:block">
                Operasional Harian • {todayFormatted}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Sistem Aktif
            </span>
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-[1440px] w-full mx-auto">
          {children}
        </main>

        {/* Mobile Bottom Quick Bar */}
        <nav className="fixed bottom-0 inset-x-0 z-20 bg-card/95 backdrop-blur-md border-t border-border flex items-center justify-around py-1.5 px-1 lg:hidden no-print">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium transition-colors",
                  active
                    ? "text-blue-600 dark:text-blue-400"
                    : "text-muted-foreground"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
