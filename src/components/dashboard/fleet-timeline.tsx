"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bike,
  Calendar,
  Car,
  ChevronLeft,
  ChevronRight,
  FileText,
  MessageCircle,
  Plus,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  cn,
  createWhatsAppUrl,
  formatDateTimeID,
  formatRupiah,
} from "@/lib/utils";

export interface TimelineBookingItem {
  id: string;
  bookingCode: string;
  vehicleId: string;
  customerName: string;
  customerPhone: string;
  startDate: string;
  endDate: string;
  packageType: string;
  driverName: string | null;
  status: string;
  paymentStatus: string;
  totalPrice: number;
  paidAmount: number;
}

export interface TimelineVehicleItem {
  id: string;
  unitNumber: number;
  unitCode: string;
  name: string;
  category: string;
  plateNumber: string;
  status: string;
  rate24h: number;
}

interface FleetTimelineProps {
  vehicles: TimelineVehicleItem[];
  bookings: TimelineBookingItem[];
}

function startOfDayLocal(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function addDaysLocal(d: Date, days: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function FleetTimeline({ vehicles, bookings }: FleetTimelineProps) {
  const [windowDays, setWindowDays] = React.useState<10 | 14>(10);
  const [offsetDays, setOffsetDays] = React.useState<number>(-1);
  const [selectedBooking, setSelectedBooking] =
    React.useState<TimelineBookingItem | null>(null);

  const todayStart = React.useMemo(() => startOfDayLocal(new Date()), []);
  const rangeStart = React.useMemo(
    () => addDaysLocal(todayStart, offsetDays),
    [todayStart, offsetDays]
  );
  const rangeEnd = React.useMemo(
    () => addDaysLocal(rangeStart, windowDays),
    [rangeStart, windowDays]
  );

  const dayColumns = React.useMemo(() => {
    return Array.from({ length: windowDays }, (_, idx) => {
      const date = addDaysLocal(rangeStart, idx);
      const isToday = date.getTime() === todayStart.getTime();
      const isWeekend = date.getDay() === 0 || date.getDay() === 6;
      return {
        date,
        isToday,
        isWeekend,
        dayName: new Intl.DateTimeFormat("id-ID", { weekday: "short" }).format(
          date
        ),
        dayNum: date.getDate(),
        monthShort: new Intl.DateTimeFormat("id-ID", { month: "short" }).format(
          date
        ),
        isoDate: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
          2,
          "0"
        )}-${String(date.getDate()).padStart(2, "0")}`,
      };
    });
  }, [rangeStart, windowDays, todayStart]);

  const totalRangeMs = rangeEnd.getTime() - rangeStart.getTime();

  const selectedVehicle = React.useMemo(() => {
    if (!selectedBooking) return null;
    return vehicles.find((v) => v.id === selectedBooking.vehicleId) ?? null;
  }, [selectedBooking, vehicles]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-3 w-3 rounded-sm bg-blue-600 inline-block" />
            Sedang Jalan (Active)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-3 w-3 rounded-sm bg-violet-500 inline-block" />
            Terjadwal (Booked)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="h-3 w-3 rounded-sm bg-amber-500 inline-block" />
            Maintenance Bengkel
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex rounded-xl border border-border p-0.5 bg-muted/50">
            <button
              type="button"
              onClick={() => setWindowDays(10)}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-lg transition-colors",
                windowDays === 10
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              )}
            >
              10 Hari
            </button>
            <button
              type="button"
              onClick={() => setWindowDays(14)}
              className={cn(
                "px-2.5 py-1 text-xs font-medium rounded-lg transition-colors",
                windowDays === 14
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              )}
            >
              14 Hari
            </button>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setOffsetDays((d) => d - 5)}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOffsetDays(-1)}
          >
            <Calendar className="h-3.5 w-3.5" />
            Hari Ini
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOffsetDays((d) => d + 5)}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Horizontal Timeline Table */}
      <div className="rounded-2xl border border-border overflow-hidden bg-card">
        <div className="overflow-x-auto timeline-scroll">
          <div className="min-w-[920px]">
            {/* Header Row */}
            <div className="grid grid-cols-[230px_1fr] border-b border-border bg-muted/40">
              <div className="sticky left-0 z-10 bg-muted/95 backdrop-blur-xs px-4 py-3 border-r border-border flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Armada (Unit 01–10)
                </span>
                <Badge tone="info">{vehicles.length}/10</Badge>
              </div>
              <div
                className="grid"
                style={{
                  gridTemplateColumns: `repeat(${windowDays}, minmax(0, 1fr))`,
                }}
              >
                {dayColumns.map((col) => (
                  <div
                    key={col.isoDate}
                    className={cn(
                      "px-1.5 py-2.5 text-center border-r last:border-r-0 border-border/60",
                      col.isToday &&
                        "bg-blue-600/10 dark:bg-blue-500/15 font-semibold",
                      !col.isToday && col.isWeekend && "bg-muted/50"
                    )}
                  >
                    <p
                      className={cn(
                        "text-[10px] uppercase",
                        col.isToday
                          ? "text-blue-600 dark:text-blue-400 font-bold"
                          : "text-muted-foreground"
                      )}
                    >
                      {col.isToday ? "HARI INI" : col.dayName}
                    </p>
                    <p className="text-sm font-bold leading-tight mt-0.5">
                      {col.dayNum}{" "}
                      <span className="text-[11px] font-normal text-muted-foreground">
                        {col.monthShort}
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 10 Vehicle Rows */}
            {vehicles.map((vehicle) => {
              const unitBookings = bookings.filter((b) => {
                if (b.vehicleId !== vehicle.id) return false;
                if (b.status !== "ACTIVE" && b.status !== "BOOKED") return false;
                const bStart = new Date(b.startDate).getTime();
                const bEnd = new Date(b.endDate).getTime();
                return bStart < rangeEnd.getTime() && bEnd > rangeStart.getTime();
              });

              return (
                <div
                  key={vehicle.id}
                  className="grid grid-cols-[230px_1fr] border-b last:border-b-0 border-border/70 hover:bg-accent/20 transition-colors"
                >
                  {/* Sticky Left Vehicle Label */}
                  <div className="sticky left-0 z-10 bg-card/95 backdrop-blur-xs px-3.5 py-3 border-r border-border flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-1.5 py-0.5 text-[10px] font-bold">
                          {vehicle.unitCode}
                        </span>
                        {vehicle.category === "MOTOR" ? (
                          <Bike className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        ) : (
                          <Car className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        )}
                        <span className="text-[11px] font-mono text-muted-foreground truncate">
                          {vehicle.plateNumber}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-foreground truncate mt-1">
                        {vehicle.name}
                      </p>
                    </div>

                    <span
                      className={cn(
                        "h-2.5 w-2.5 rounded-full shrink-0",
                        vehicle.status === "AVAILABLE" && "bg-emerald-500",
                        vehicle.status === "RENTED" && "bg-blue-600",
                        vehicle.status === "MAINTENANCE" && "bg-amber-500"
                      )}
                      title={`Status: ${vehicle.status}`}
                    />
                  </div>

                  {/* Horizontal Timeline Track */}
                  <div className="relative h-16">
                    {/* Background Day Cells (clickable to create new booking on date) */}
                    <div
                      className="grid h-full"
                      style={{
                        gridTemplateColumns: `repeat(${windowDays}, minmax(0, 1fr))`,
                      }}
                    >
                      {dayColumns.map((col) => (
                        <Link
                          key={col.isoDate}
                          href={
                            vehicle.status === "MAINTENANCE"
                              ? "/vehicles"
                              : `/bookings?new=1&vehicleId=${vehicle.id}&date=${col.isoDate}`
                          }
                          title={
                            vehicle.status === "MAINTENANCE"
                              ? `${vehicle.unitCode} sedang Maintenance`
                              : `Klik untuk booking ${vehicle.unitCode} pada ${col.isoDate}`
                          }
                          className={cn(
                            "group border-r last:border-r-0 border-border/50 h-full flex items-center justify-center transition-colors",
                            col.isToday && "bg-blue-600/5 dark:bg-blue-500/10",
                            !col.isToday && col.isWeekend && "bg-muted/25",
                            vehicle.status !== "MAINTENANCE" &&
                              "hover:bg-emerald-500/10"
                          )}
                        >
                          {vehicle.status !== "MAINTENANCE" && (
                            <Plus className="h-3.5 w-3.5 text-emerald-600 opacity-0 group-hover:opacity-70 transition-opacity" />
                          )}
                        </Link>
                      ))}
                    </div>

                    {/* Maintenance Banner if vehicle is currently in workshop */}
                    {vehicle.status === "MAINTENANCE" && (
                      <div className="absolute inset-y-2.5 left-2 right-2 rounded-lg bg-amber-500/15 border border-amber-500/40 px-3 flex items-center gap-2 pointer-events-none">
                        <Wrench className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 truncate">
                          Unit Sedang Maintenance / Perawatan Bengkel (Terkunci dari Booking Baru)
                        </span>
                      </div>
                    )}

                    {/* Booking Bars */}
                    {unitBookings.map((booking) => {
                      const startMs = Math.max(
                        rangeStart.getTime(),
                        new Date(booking.startDate).getTime()
                      );
                      const endMs = Math.min(
                        rangeEnd.getTime(),
                        new Date(booking.endDate).getTime()
                      );
                      const leftPct =
                        ((startMs - rangeStart.getTime()) / totalRangeMs) * 100;
                      const widthPct = Math.max(
                        2.5,
                        ((endMs - startMs) / totalRangeMs) * 100
                      );

                      const isActive = booking.status === "ACTIVE";

                      return (
                        <button
                          key={booking.id}
                          type="button"
                          onClick={() => setSelectedBooking(booking)}
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                          }}
                          className={cn(
                            "absolute top-2.5 bottom-2.5 z-10 rounded-lg px-2.5 text-left text-white shadow-sm flex items-center justify-between gap-1.5 overflow-hidden transition-transform hover:scale-[1.01] focus:outline-none focus:ring-2 focus:ring-ring",
                            isActive
                              ? "bg-gradient-to-r from-blue-600 to-blue-500"
                              : "bg-gradient-to-r from-violet-600 to-indigo-500"
                          )}
                          title={`${booking.customerName} (${formatDateTimeID(
                            booking.startDate
                          )} - ${formatDateTimeID(booking.endDate)})`}
                        >
                          <span className="text-[11px] font-semibold truncate">
                            {booking.customerName}
                          </span>
                          <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded shrink-0 hidden sm:inline">
                            {booking.packageType === "DENGAN_SOPIR"
                              ? "+Sopir"
                              : "Lepas Kunci"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Detail Modal when clicking any Timeline Bar */}
      <Modal
        open={Boolean(selectedBooking)}
        onOpenChange={(o) => !o && setSelectedBooking(null)}
        title={
          selectedBooking
            ? `Detail Jadwal ${selectedBooking.bookingCode}`
            : "Detail Jadwal"
        }
        description="Ringkasan jadwal unit pada timeline ketersediaan Artha Rent"
        maxWidthClass="max-w-lg"
      >
        {selectedBooking && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl bg-muted/60 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Unit Armada</span>
                <span className="font-semibold">
                  {selectedVehicle?.unitCode} • {selectedVehicle?.name} (
                  {selectedVehicle?.plateNumber})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Penyewa</span>
                <span className="font-semibold">
                  {selectedBooking.customerName}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Mulai Sewa</span>
                <span>{formatDateTimeID(selectedBooking.startDate)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  Jadwal Kembali
                </span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {formatDateTimeID(selectedBooking.endDate)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Paket</span>
                <Badge tone="info">
                  {selectedBooking.packageType === "DENGAN_SOPIR"
                    ? `Dengan Sopir (${selectedBooking.driverName || "Artha"})`
                    : "Lepas Kunci"}
                </Badge>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span className="text-xs text-muted-foreground">
                  Total Biaya / Bayar
                </span>
                <span className="font-bold">
                  {formatRupiah(selectedBooking.totalPrice)} (
                  {selectedBooking.paymentStatus})
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <a
                href={createWhatsAppUrl(
                  selectedBooking.customerPhone,
                  `Halo Kak ${selectedBooking.customerName}, kami dari *Artha Rent* mengonfirmasi jadwal sewa *${selectedVehicle?.name} (${selectedVehicle?.plateNumber})* dengan kode *${selectedBooking.bookingCode}*.\nJadwal Pengembalian: ${formatDateTimeID(
                    selectedBooking.endDate
                  )}.\nTerima kasih!`
                )}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="success" size="sm">
                  <MessageCircle className="h-4 w-4" />
                  Hubungi WA
                </Button>
              </a>
              <Link href={`/bookings/${selectedBooking.id}/print`}>
                <Button variant="outline" size="sm">
                  <FileText className="h-4 w-4" />
                  Invoice & Perjanjian
                </Button>
              </Link>
              <Link href="/bookings">
                <Button variant="primary" size="sm">
                  Kelola di Booking
                </Button>
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
