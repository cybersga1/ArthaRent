import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  Car,
  CheckCircle2,
  Clock,
  MessageCircle,
  ShieldAlert,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  MAX_FLEET_UNITS,
  createWhatsAppUrl,
  formatDateID,
  formatDateTimeID,
  formatRupiah,
} from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FleetTimeline } from "@/components/dashboard/fleet-timeline";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
    23,
    59,
    59,
    999
  );

  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  const [vehicles, activeAndBooked, monthTransactions] = await Promise.all([
    prisma.vehicle.findMany({
      orderBy: { unitNumber: "asc" },
    }),
    prisma.booking.findMany({
      where: { status: { in: ["ACTIVE", "BOOKED"] } },
      include: { customer: true, vehicle: true },
      orderBy: { endDate: "asc" },
    }),
    prisma.transaction.findMany({
      where: {
        date: { gte: startOfMonth, lte: endOfMonth },
      },
    }),
  ]);

  const totalUnits = vehicles.length;
  const availableUnits = vehicles.filter((v) => v.status === "AVAILABLE").length;
  const rentedUnits = vehicles.filter((v) => v.status === "RENTED").length;
  const maintenanceUnits = vehicles.filter(
    (v) => v.status === "MAINTENANCE"
  ).length;

  const monthlyIncome = monthTransactions
    .filter((t) => t.type === "INCOME")
    .reduce((acc, t) => acc + t.amount, 0);

  const monthlyExpense = monthTransactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((acc, t) => acc + t.amount, 0);

  const netCashflowMonth = monthlyIncome - monthlyExpense;

  // Reminders: Returning today or overdue
  const dueReturnsToday = activeAndBooked.filter(
    (b) => b.status === "ACTIVE" && b.endDate <= endOfToday
  );

  // Reminders: Tax, STNK, or Next Service within next 30 days
  const thirtyDaysAhead = new Date(now);
  thirtyDaysAhead.setDate(thirtyDaysAhead.getDate() + 30);

  interface VehicleAlert {
    id: string;
    unitCode: string;
    vehicleName: string;
    plateNumber: string;
    alertType: "PAJAK" | "STNK" | "SERVIS";
    dueDate: Date;
    daysLeft: number;
  }

  const maintenanceAndTaxAlerts: VehicleAlert[] = [];
  for (const v of vehicles) {
    const calcDays = (target: Date) =>
      Math.ceil((target.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24));

    if (v.taxExpiry <= thirtyDaysAhead) {
      maintenanceAndTaxAlerts.push({
        id: `${v.id}-tax`,
        unitCode: v.unitCode,
        vehicleName: v.name,
        plateNumber: v.plateNumber,
        alertType: "PAJAK",
        dueDate: v.taxExpiry,
        daysLeft: calcDays(v.taxExpiry),
      });
    }
    if (v.stnkExpiry <= thirtyDaysAhead) {
      maintenanceAndTaxAlerts.push({
        id: `${v.id}-stnk`,
        unitCode: v.unitCode,
        vehicleName: v.name,
        plateNumber: v.plateNumber,
        alertType: "STNK",
        dueDate: v.stnkExpiry,
        daysLeft: calcDays(v.stnkExpiry),
      });
    }
    if (v.nextServiceDate && v.nextServiceDate <= thirtyDaysAhead) {
      maintenanceAndTaxAlerts.push({
        id: `${v.id}-srv`,
        unitCode: v.unitCode,
        vehicleName: v.name,
        plateNumber: v.plateNumber,
        alertType: "SERVIS",
        dueDate: v.nextServiceDate,
        daysLeft: calcDays(v.nextServiceDate),
      });
    }
  }
  maintenanceAndTaxAlerts.sort((a, b) => a.daysLeft - b.daysLeft);

  const timelineVehicles = vehicles.map((v) => ({
    id: v.id,
    unitNumber: v.unitNumber,
    unitCode: v.unitCode,
    name: v.name,
    category: v.category,
    plateNumber: v.plateNumber,
    status: v.status,
    rate24h: v.rate24h,
  }));

  const timelineBookings = activeAndBooked.map((b) => ({
    id: b.id,
    bookingCode: b.bookingCode,
    vehicleId: b.vehicleId,
    customerName: b.customer.name,
    customerPhone: b.customer.phone,
    startDate: b.startDate.toISOString(),
    endDate: b.endDate.toISOString(),
    packageType: b.packageType,
    driverName: b.driverName,
    status: b.status,
    paymentStatus: b.paymentStatus,
    totalPrice: b.totalPrice,
    paidAmount: b.paidAmount,
  }));

  return (
    <div className="space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Dashboard Operasional Artha Rent
          </h1>
          <p className="text-sm text-muted-foreground">
            Pantauan real-time ketersediaan 10 armada, pengembalian hari ini, perawatan, dan arus kas bulanan.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/vehicles">
            <Button variant="outline" size="sm">
              Kelola 10 Unit
            </Button>
          </Link>
          <Link href="/bookings?new=1">
            <Button size="sm">+ Transaksi Baru</Button>
          </Link>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Armada
            </span>
            <div className="h-8 w-8 rounded-xl bg-slate-500/10 flex items-center justify-center text-slate-700 dark:text-slate-300">
              <Car className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold">
              {totalUnits}{" "}
              <span className="text-sm font-normal text-muted-foreground">
                / {MAX_FLEET_UNITS} Unit
              </span>
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              {vehicles.filter((v) => v.category === "MOBIL").length} Mobil •{" "}
              {vehicles.filter((v) => v.category === "MOTOR").length} Motor
            </p>
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Unit Tersedia
            </span>
            <div className="h-8 w-8 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
              {availableUnits} Unit
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Siap disewakan hari ini
            </p>
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Sedang Disewa
            </span>
            <div className="h-8 w-8 rounded-xl bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {rentedUnits} Unit
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Utilisasi aktif {totalUnits > 0 ? Math.round((rentedUnits / totalUnits) * 100) : 0}%
            </p>
          </div>
        </Card>

        <Card className="p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Unit Maintenance
            </span>
            <div className="h-8 w-8 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Wrench className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">
              {maintenanceUnits} Unit
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Servis / perbaikan bengkel
            </p>
          </div>
        </Card>

        <Card className="col-span-2 lg:col-span-1 p-4 flex flex-col justify-between bg-gradient-to-br from-blue-600 to-indigo-700 text-white border-0 shadow-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-blue-100">
              Pendapatan Bulan Ini
            </span>
            <div className="h-8 w-8 rounded-xl bg-white/15 flex items-center justify-center text-white">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xl font-bold tracking-tight">
              {formatRupiah(monthlyIncome)}
            </p>
            <p className="text-[11px] text-blue-100 mt-1">
              Kas Bersih: <strong>{formatRupiah(netCashflowMonth)}</strong>
            </p>
          </div>
        </Card>
      </div>

      {/* Horizontal 10-Vehicle Availability Calendar / Timeline */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle>
              Kalender & Timeline Ketersediaan 10 Kendaraan
            </CardTitle>
            <CardDescription>
              Visualisasi jadwal horizontal Unit 01 s.d. Unit 10 untuk mencegah bentrok jadwal (double-booking). Klik bar untuk detail atau klik sel kosong untuk pesan unit.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <FleetTimeline
            vehicles={timelineVehicles}
            bookings={timelineBookings}
          />
        </CardContent>
      </Card>

      {/* Operational Reminder Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Returns Today / Overdue */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-600 dark:text-blue-400">
                <CalendarClock className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>Jadwal Pengembalian Hari Ini</CardTitle>
                <CardDescription>
                  Unit sedang jalan yang jatuh tempo kembali hari ini / terlambat
                </CardDescription>
              </div>
            </div>
            <Badge tone={dueReturnsToday.length > 0 ? "warning" : "success"}>
              {dueReturnsToday.length} Jadwal
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {dueReturnsToday.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Tidak ada jadwal pengembalian unit pada hari ini.
              </div>
            ) : (
              dueReturnsToday.map((item) => {
                const isOverdue = item.endDate < now;
                const unpaidBalance = Math.max(
                  0,
                  item.totalPrice - item.paidAmount
                );
                const waReminderText = `Halo Kak ${item.customer.name}, kami dari *Artha Rent* mengingatkan jadwal pengembalian kendaraan *${item.vehicle.name} (${item.vehicle.plateNumber})* pada hari ini pukul *${formatDateTimeID(
                  item.endDate
                )}*.\n${
                  unpaidBalance > 0
                    ? `Sisa pelunasan tagihan: *${formatRupiah(unpaidBalance)}*.\n`
                    : ""
                }Mohon konfirmasi posisi pengembalian unit ya Kak. Terima kasih!`;

                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/30"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900">
                          {item.vehicle.unitCode}
                        </span>
                        <span className="font-semibold text-sm">
                          {item.vehicle.name}
                        </span>
                        <span className="text-xs font-mono text-muted-foreground">
                          ({item.vehicle.plateNumber})
                        </span>
                        {isOverdue && (
                          <Badge tone="danger">Lewat Jam Kembali!</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Penyewa: <strong className="text-foreground">{item.customer.name}</strong> • Batas Kembali:{" "}
                        <strong className="text-blue-600 dark:text-blue-400">
                          {formatDateTimeID(item.endDate)}
                        </strong>
                      </p>
                      {unpaidBalance > 0 && (
                        <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                          Belum Lunas: kurang {formatRupiah(unpaidBalance)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={createWhatsAppUrl(
                          item.customer.phone,
                          waReminderText
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button variant="success" size="sm">
                          <MessageCircle className="h-3.5 w-3.5" />
                          Ingatkan WA
                        </Button>
                      </a>
                      <Link href="/bookings">
                        <Button variant="outline" size="sm">
                          Proses
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Right: Tax, STNK & Service Due Reminders */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>Pengingat Servis & Pajak/STNK</CardTitle>
                <CardDescription>
                  Jadwal perawatan rutin & pajak kendaraan dalam ≤ 30 hari ke depan
                </CardDescription>
              </div>
            </div>
            <Badge
              tone={maintenanceAndTaxAlerts.length > 0 ? "danger" : "success"}
            >
              {maintenanceAndTaxAlerts.length} Pengingat
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {maintenanceAndTaxAlerts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Seluruh pajak, STNK, dan jadwal servis 10 kendaraan masih aman (&gt; 30 hari).
              </div>
            ) : (
              maintenanceAndTaxAlerts.map((alert) => {
                const isUrgent = alert.daysLeft <= 7;
                return (
                  <div
                    key={alert.id}
                    className="rounded-xl border border-border p-3.5 flex items-center justify-between gap-3 bg-muted/30"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge
                          tone={
                            alert.alertType === "SERVIS" ? "warning" : "purple"
                          }
                        >
                          {alert.alertType === "SERVIS"
                            ? "Jadwal Servis / Oli"
                            : alert.alertType === "PAJAK"
                            ? "Pajak Tahunan"
                            : "Perpanjangan STNK"}
                        </Badge>
                        <span className="font-semibold text-sm">
                          {alert.unitCode} • {alert.vehicleName}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Plat: <span className="font-mono">{alert.plateNumber}</span> • Jatuh Tempo:{" "}
                        <strong className="text-foreground">
                          {formatDateID(alert.dueDate)}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Badge tone={isUrgent ? "danger" : "warning"}>
                        <AlertTriangle className="h-3 w-3" />
                        {alert.daysLeft < 0
                          ? `Terlambat ${Math.abs(alert.daysLeft)} hr`
                          : alert.daysLeft === 0
                          ? "Hari Ini!"
                          : `H-${alert.daysLeft} Hari`}
                      </Badge>
                      <Link href="/vehicles">
                        <Button variant="ghost" size="icon" title="Buka Armada">
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
