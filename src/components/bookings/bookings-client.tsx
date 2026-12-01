"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  MessageCircle,
  Play,
  Plus,
  RotateCcw,
  Search,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  cancelBookingAction,
  completeBookingAction,
  createBookingAction,
  startBookingAction,
} from "@/app/actions/bookings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  FieldLabel,
  Input,
  SelectField,
  Textarea,
} from "@/components/ui/form-fields";
import { Modal } from "@/components/ui/modal";
import {
  calculateRentalPricing,
  createWhatsAppUrl,
  formatDateTimeID,
  formatRupiah,
} from "@/lib/utils";

export interface BookingVehicleOption {
  id: string;
  unitCode: string;
  name: string;
  plateNumber: string;
  category: string;
  status: string;
  rate12h: number;
  rate24h: number;
  driverFeePerDay: number;
  odometer: number;
}

export interface BookingCustomerOption {
  id: string;
  name: string;
  phone: string;
  ktpNumber: string;
  verificationStatus: string;
  isBlacklisted: boolean;
  blacklistReason: string | null;
}

export interface SerializedBooking {
  id: string;
  bookingCode: string;
  vehicleId: string;
  vehicleUnitCode: string;
  vehicleName: string;
  vehiclePlate: string;
  vehicleOdometer: number;
  customerId: string;
  customerName: string;
  customerPhone: string;
  startDate: string;
  endDate: string;
  actualReturnDate: string | null;
  packageType: string;
  driverName: string | null;
  durationHours: number;
  basePrice: number;
  driverCost: number;
  deliveryFee: number;
  overtimeFee: number;
  lateFine: number;
  discount: number;
  totalPrice: number;
  paidAmount: number;
  paymentStatus: string;
  status: string;
  pickupLocation: string | null;
  guaranteeItem: string | null;
  notes: string | null;
}

function toLocalDateTimeInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function BookingsClient({
  bookings,
  vehicles,
  customers,
  initialNewOpen,
  initialVehicleId,
  initialDate,
}: {
  bookings: SerializedBooking[];
  vehicles: BookingVehicleOption[];
  customers: BookingCustomerOption[];
  initialNewOpen?: boolean;
  initialVehicleId?: string;
  initialDate?: string;
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [statusTab, setStatusTab] = React.useState("ALL");

  const defaultStart = React.useMemo(() => {
    if (initialDate) {
      return `${initialDate}T09:00`;
    }
    const d = new Date();
    d.setMinutes(0, 0, 0);
    d.setHours(d.getHours() + 1);
    return toLocalDateTimeInput(d);
  }, [initialDate]);

  const defaultEnd = React.useMemo(() => {
    const base = new Date(defaultStart);
    base.setHours(base.getHours() + 24);
    return toLocalDateTimeInput(base);
  }, [defaultStart]);

  const firstEligibleVehicle =
    vehicles.find((v) => v.id === initialVehicleId)?.id ||
    vehicles.find((v) => v.status !== "MAINTENANCE")?.id ||
    vehicles[0]?.id ||
    "";

  const firstEligibleCustomer =
    customers.find((c) => !c.isBlacklisted)?.id || customers[0]?.id || "";

  const [createOpen, setCreateOpen] = React.useState(Boolean(initialNewOpen));
  const [returnBooking, setReturnBooking] =
    React.useState<SerializedBooking | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [form, setForm] = React.useState({
    vehicleId: firstEligibleVehicle,
    customerId: firstEligibleCustomer,
    startDate: defaultStart,
    endDate: defaultEnd,
    packageType: "LEPAS_KUNCI" as "LEPAS_KUNCI" | "DENGAN_SOPIR",
    driverName: "",
    deliveryFee: 0,
    discount: 0,
    paidAmount: 0,
    paymentMethod: "TRANSFER" as "TRANSFER" | "TUNAI" | "QRIS",
    initialStatus: "BOOKED" as "BOOKED" | "ACTIVE",
    pickupLocation: "Garasi Artha Rent",
    guaranteeItem: "KTP Asli + Deposit Rp 500.000",
    notes: "",
  });

  // Return modal state
  const [returnForm, setReturnForm] = React.useState({
    overtimeFee: 0,
    lateFine: 0,
    settleRemainingPayment: true,
    paymentMethod: "TRANSFER" as "TRANSFER" | "TUNAI" | "QRIS",
    returnOdometer: 0,
    notes: "",
  });

  const selectedVehicle = vehicles.find((v) => v.id === form.vehicleId);
  const selectedCustomer = customers.find((c) => c.id === form.customerId);

  // Instant client-side availability & overlap check
  const liveAvailability = React.useMemo(() => {
    if (!selectedVehicle) {
      return { ok: false, message: "Pilih unit kendaraan terlebih dahulu." };
    }
    if (selectedVehicle.status === "MAINTENANCE") {
      return {
        ok: false,
        message: `${selectedVehicle.unitCode} (${selectedVehicle.name}) sedang Maintenance di bengkel.`,
      };
    }

    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
      return {
        ok: false,
        message: "Jam selesai sewa harus lebih besar dari jam mulai sewa.",
      };
    }

    const conflict = bookings.find((b) => {
      if (b.vehicleId !== selectedVehicle.id) return false;
      if (b.status !== "BOOKED" && b.status !== "ACTIVE") return false;
      const bStart = new Date(b.startDate);
      const bEnd = new Date(b.endDate);
      return start < bEnd && end > bStart;
    });

    if (conflict) {
      return {
        ok: false,
        message: `Bentrok jadwal dengan ${conflict.bookingCode} (${
          conflict.customerName
        }) pada ${formatDateTimeID(conflict.startDate)} – ${formatDateTimeID(
          conflict.endDate
        )}.`,
      };
    }

    return {
      ok: true,
      message: `${selectedVehicle.unitCode} tersedia untuk rentang tanggal & jam ini.`,
    };
  }, [selectedVehicle, form.startDate, form.endDate, bookings]);

  // Automatic Pricing Calculation
  const pricingPreview = React.useMemo(() => {
    if (!selectedVehicle) return null;
    const start = new Date(form.startDate);
    const end = new Date(form.endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
      return null;
    }
    return calculateRentalPricing({
      startDate: start,
      endDate: end,
      rate12h: selectedVehicle.rate12h,
      rate24h: selectedVehicle.rate24h,
      packageType: form.packageType,
      driverFeePerDay: selectedVehicle.driverFeePerDay,
      deliveryFee: Number(form.deliveryFee) || 0,
      discount: Number(form.discount) || 0,
    });
  }, [
    selectedVehicle,
    form.startDate,
    form.endDate,
    form.packageType,
    form.deliveryFee,
    form.discount,
  ]);

  const applyQuickDuration = (hoursToAdd: number) => {
    const start = new Date(form.startDate);
    if (isNaN(start.getTime())) return;
    const nextEnd = new Date(start.getTime() + hoursToAdd * 60 * 60 * 1000);
    setForm((prev) => ({ ...prev, endDate: toLocalDateTimeInput(nextEnd) }));
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const res = await createBookingAction({
      vehicleId: form.vehicleId,
      customerId: form.customerId,
      startDate: new Date(form.startDate).toISOString(),
      endDate: new Date(form.endDate).toISOString(),
      packageType: form.packageType,
      driverName: form.driverName || undefined,
      deliveryFee: Number(form.deliveryFee) || 0,
      discount: Number(form.discount) || 0,
      paidAmount: Number(form.paidAmount) || 0,
      paymentMethod: form.paymentMethod,
      initialStatus: form.initialStatus,
      pickupLocation: form.pickupLocation,
      guaranteeItem: form.guaranteeItem,
      notes: form.notes,
    });

    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Gagal menyimpan transaksi sewa.");
      return;
    }

    setCreateOpen(false);
    router.replace("/bookings");
    router.refresh();
  };

  const handleStartRental = async (b: SerializedBooking) => {
    const res = await startBookingAction(b.id);
    if (!res.ok) {
      window.alert(res.error);
      return;
    }
    router.refresh();
  };

  const handleCompleteReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnBooking) return;
    setSubmitting(true);

    const res = await completeBookingAction({
      bookingId: returnBooking.id,
      overtimeFee: Number(returnForm.overtimeFee) || 0,
      lateFine: Number(returnForm.lateFine) || 0,
      settleRemainingPayment: returnForm.settleRemainingPayment,
      paymentMethod: returnForm.paymentMethod,
      returnOdometer: Number(returnForm.returnOdometer) || undefined,
      notes: returnForm.notes || undefined,
    });

    setSubmitting(false);
    if (!res.ok) {
      window.alert(res.error);
      return;
    }
    setReturnBooking(null);
    router.refresh();
  };

  const handleCancel = async (b: SerializedBooking) => {
    if (
      !window.confirm(
        `Batalkan pesanan sewa ${b.bookingCode} atas nama ${b.customerName}?`
      )
    ) {
      return;
    }
    const res = await cancelBookingAction(b.id);
    if (!res.ok) {
      window.alert(res.error);
      return;
    }
    router.refresh();
  };

  const filteredBookings = bookings.filter((b) => {
    const q = search.toLowerCase();
    const matchesSearch =
      b.bookingCode.toLowerCase().includes(q) ||
      b.customerName.toLowerCase().includes(q) ||
      b.vehicleName.toLowerCase().includes(q) ||
      b.vehiclePlate.toLowerCase().includes(q);
    const matchesTab = statusTab === "ALL" || b.status === statusTab;
    return matchesSearch && matchesTab;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Sistem Booking & Transaksi Sewa
          </h1>
          <p className="text-sm text-muted-foreground">
            Validasi anti-bentrok jadwal otomatis, paket Lepas Kunci / Dengan Sopir, kalkulasi denda/overtime, & cetak Perjanjian Sewa.
          </p>
        </div>

        <Button
          onClick={() => {
            setErrorMsg(null);
            setCreateOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Buat Pesanan Sewa
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "ALL", label: "Semua Transaksi" },
            { id: "ACTIVE", label: "Sedang Jalan" },
            { id: "BOOKED", label: "Terjadwal" },
            { id: "COMPLETED", label: "Selesai" },
            { id: "CANCELLED", label: "Dibatalkan" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                statusTab === tab.id
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
          <Input
            placeholder="Cari No. Invoice, penyewa, plat..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Bookings List */}
      <div className="space-y-3">
        {filteredBookings.length === 0 ? (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            Belum ada transaksi sewa yang sesuai dengan pencarian.
          </Card>
        ) : (
          filteredBookings.map((b) => {
            const remaining = Math.max(0, b.totalPrice - b.paidAmount);
            const waInvoiceText = `*INVOICE SEWA KENDARAAN - ARTHA RENT*\nNo. Booking: *${
              b.bookingCode
            }*\nPenyewa: *${b.customerName}*\nUnit: *${b.vehicleUnitCode} - ${
              b.vehicleName
            } (${b.vehiclePlate})*\nPaket: *${
              b.packageType === "DENGAN_SOPIR"
                ? `Dengan Sopir (${b.driverName || "Artha Rent"})`
                : "Lepas Kunci"
            }*\nMulai: ${formatDateTimeID(
              b.startDate
            )}\nSelesai: ${formatDateTimeID(
              b.endDate
            )}\nTotal Biaya: *${formatRupiah(
              b.totalPrice
            )}*\nSudah Dibayar: *${formatRupiah(b.paidAmount)}*\nSisa Tagihan: *${formatRupiah(
              remaining
            )}*\n\nTerima kasih telah mempercayakan perjalanan Anda bersama *Artha Rent*!`;

            return (
              <Card key={b.id} className="p-4 sm:p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                        {b.bookingCode}
                      </span>
                      <Badge
                        tone={
                          b.status === "ACTIVE"
                            ? "info"
                            : b.status === "BOOKED"
                            ? "purple"
                            : b.status === "COMPLETED"
                            ? "success"
                            : "neutral"
                        }
                      >
                        {b.status === "ACTIVE"
                          ? "Sedang Jalan"
                          : b.status === "BOOKED"
                          ? "Terjadwal"
                          : b.status === "COMPLETED"
                          ? "Selesai"
                          : "Dibatalkan"}
                      </Badge>
                      <Badge
                        tone={
                          b.paymentStatus === "PAID"
                            ? "success"
                            : b.paymentStatus === "DP"
                            ? "warning"
                            : "danger"
                        }
                      >
                        {b.paymentStatus === "PAID"
                          ? "Lunas"
                          : b.paymentStatus === "DP"
                          ? `DP (${formatRupiah(b.paidAmount)})`
                          : "Belum Bayar"}
                      </Badge>
                      <Badge tone="neutral">
                        {b.packageType === "DENGAN_SOPIR"
                          ? `Dengan Sopir${
                              b.driverName ? `: ${b.driverName}` : ""
                            }`
                          : "Lepas Kunci"}
                      </Badge>
                    </div>

                    <div>
                      <p className="font-bold text-base">
                        {b.vehicleUnitCode} • {b.vehicleName}{" "}
                        <span className="font-mono text-xs font-normal text-muted-foreground">
                          ({b.vehiclePlate})
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Penyewa:{" "}
                        <strong className="text-foreground">
                          {b.customerName}
                        </strong>{" "}
                        ({b.customerPhone}) • Jaminan:{" "}
                        {b.guaranteeItem || "KTP Asli"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span>
                        Mulai:{" "}
                        <strong className="text-foreground">
                          {formatDateTimeID(b.startDate)}
                        </strong>
                      </span>
                      <span>
                        Selesai:{" "}
                        <strong className="text-foreground">
                          {formatDateTimeID(b.endDate)}
                        </strong>{" "}
                        ({b.durationHours} jam)
                      </span>
                      {(b.overtimeFee > 0 || b.lateFine > 0) && (
                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                          + Overtime/Denda:{" "}
                          {formatRupiah(b.overtimeFee + b.lateFine)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right Price & Action Buttons */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-3 border-t lg:border-t-0 pt-3 lg:pt-0 border-border">
                    <div className="lg:text-right">
                      <span className="text-[11px] text-muted-foreground block">
                        Total Transaksi
                      </span>
                      <span className="text-lg font-bold">
                        {formatRupiah(b.totalPrice)}
                      </span>
                      {remaining > 0 && b.status !== "CANCELLED" && (
                        <span className="block text-xs text-rose-600 dark:text-rose-400 font-medium">
                          Kurang Bayar: {formatRupiah(remaining)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {b.status === "BOOKED" && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => handleStartRental(b)}
                        >
                          <Play className="h-3.5 w-3.5" />
                          Serah Terima Jalan
                        </Button>
                      )}

                      {b.status === "ACTIVE" && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            setReturnForm({
                              overtimeFee: b.overtimeFee,
                              lateFine: b.lateFine,
                              settleRemainingPayment: true,
                              paymentMethod: "TRANSFER",
                              returnOdometer: b.vehicleOdometer,
                              notes: b.notes || "",
                            });
                            setReturnBooking(b);
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Pengembalian Unit
                        </Button>
                      )}

                      <a
                        href={createWhatsAppUrl(b.customerPhone, waInvoiceText)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Button size="sm" variant="success">
                          <MessageCircle className="h-3.5 w-3.5" />
                          WA Tagihan
                        </Button>
                      </a>

                      <Link href={`/bookings/${b.id}/print`}>
                        <Button size="sm" variant="outline">
                          <FileText className="h-3.5 w-3.5" />
                          Invoice & SPK
                        </Button>
                      </Link>

                      {(b.status === "BOOKED" || b.status === "ACTIVE") && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleCancel(b)}
                          title="Batalkan Pesanan"
                          className="text-rose-600"
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Create New Booking Modal */}
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Pemesanan & Transaksi Sewa Baru — Artha Rent"
        description="Sistem memeriksa ketersediaan jadwal 10 unit secara otomatis sebelum menyimpan pesanan."
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleCreateBooking} className="space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-600 dark:text-rose-400 font-medium">
              {errorMsg}
            </div>
          )}

          {/* Live Availability Indicator */}
          <div
            className={`rounded-xl border p-3.5 flex items-start gap-2.5 text-xs ${
              liveAvailability.ok
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300"
            }`}
          >
            {liveAvailability.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold">
                {liveAvailability.ok
                  ? "Jadwal Kendaraan Tersedia"
                  : "Jadwal Tidak Tersedia / Bentrok!"}
              </p>
              <p className="mt-0.5">{liveAvailability.message}</p>
            </div>
          </div>

          {/* Blacklist Customer Warning */}
          {selectedCustomer?.isBlacklisted && (
            <div className="rounded-xl bg-rose-600 text-white p-3.5 text-xs flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">
                  PERINGATAN: Pelanggan Berstatus BLACKLIST!
                </p>
                <p>
                  {selectedCustomer.blacklistReason ||
                    "Penyewa tercatat bermasalah pada riwayat sewa sebelumnya."}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <FieldLabel>Pilih Kendaraan (Armada 1–10) *</FieldLabel>
              <SelectField
                value={form.vehicleId}
                onChange={(e) =>
                  setForm({ ...form, vehicleId: e.target.value })
                }
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.unitCode} - {v.name} ({v.plateNumber}){" "}
                    {v.status === "MAINTENANCE" ? "[MAINTENANCE]" : ""}
                  </option>
                ))}
              </SelectField>
            </div>

            <div>
              <FieldLabel>Pilih Penyewa (CRM Pelanggan) *</FieldLabel>
              <SelectField
                value={form.customerId}
                onChange={(e) =>
                  setForm({ ...form, customerId: e.target.value })
                }
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone}){" "}
                    {c.isBlacklisted ? "⛔ BLACKLIST" : ""}
                  </option>
                ))}
              </SelectField>
            </div>

            <div>
              <FieldLabel>Tanggal & Jam Mulai Sewa *</FieldLabel>
              <Input
                type="datetime-local"
                required
                value={form.startDate}
                onChange={(e) =>
                  setForm({ ...form, startDate: e.target.value })
                }
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <FieldLabel className="mb-0">
                  Tanggal & Jam Pengembalian *
                </FieldLabel>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => applyQuickDuration(12)}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-secondary font-semibold hover:bg-accent"
                  >
                    +12 Jam
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickDuration(24)}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-secondary font-semibold hover:bg-accent"
                  >
                    +1 Hari
                  </button>
                  <button
                    type="button"
                    onClick={() => applyQuickDuration(72)}
                    className="text-[10px] px-1.5 py-0.5 rounded bg-secondary font-semibold hover:bg-accent"
                  >
                    +3 Hari
                  </button>
                </div>
              </div>
              <Input
                type="datetime-local"
                required
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              />
            </div>

            <div>
              <FieldLabel>Pilihan Paket Layanan *</FieldLabel>
              <SelectField
                value={form.packageType}
                onChange={(e) =>
                  setForm({
                    ...form,
                    packageType: e.target.value as
                      | "LEPAS_KUNCI"
                      | "DENGAN_SOPIR",
                  })
                }
              >
                <option value="LEPAS_KUNCI">Lepas Kunci (Self Drive)</option>
                <option value="DENGAN_SOPIR">
                  Dengan Sopir (+
                  {selectedVehicle
                    ? formatRupiah(selectedVehicle.driverFeePerDay)
                    : "Rp 200.000"}
                  /hari)
                </option>
              </SelectField>
            </div>

            {form.packageType === "DENGAN_SOPIR" ? (
              <div>
                <FieldLabel>Nama Sopir Bertugas</FieldLabel>
                <Input
                  placeholder="Contoh: Pak Slamet Riyadi"
                  value={form.driverName}
                  onChange={(e) =>
                    setForm({ ...form, driverName: e.target.value })
                  }
                />
              </div>
            ) : (
              <div>
                <FieldLabel>Jaminan Penyewa (Lepas Kunci)</FieldLabel>
                <Input
                  placeholder="KTP Asli + Motor / Deposit"
                  value={form.guaranteeItem}
                  onChange={(e) =>
                    setForm({ ...form, guaranteeItem: e.target.value })
                  }
                />
              </div>
            )}

            <div>
              <FieldLabel>Biaya Antar-Jemput Unit (Rp)</FieldLabel>
              <Input
                type="number"
                min={0}
                step={5000}
                value={form.deliveryFee}
                onChange={(e) =>
                  setForm({ ...form, deliveryFee: Number(e.target.value) })
                }
              />
            </div>

            <div>
              <FieldLabel>Potongan Diskon (Rp)</FieldLabel>
              <Input
                type="number"
                min={0}
                step={5000}
                value={form.discount}
                onChange={(e) =>
                  setForm({ ...form, discount: Number(e.target.value) })
                }
              />
            </div>

            <div>
              <FieldLabel>Lokasi Pengambilan / Pengantaran</FieldLabel>
              <Input
                value={form.pickupLocation}
                onChange={(e) =>
                  setForm({ ...form, pickupLocation: e.target.value })
                }
              />
            </div>

            <div>
              <FieldLabel>Status Awal Kendaraan *</FieldLabel>
              <SelectField
                value={form.initialStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    initialStatus: e.target.value as "BOOKED" | "ACTIVE",
                  })
                }
              >
                <option value="BOOKED">
                  Booked (Reservasi Terjadwal)
                </option>
                <option value="ACTIVE">
                  Active (Langsung Serah Terima Jalan Sekarang)
                </option>
              </SelectField>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <FieldLabel className="mb-0">
                  Nominal Pembayaran Masuk / DP (Rp)
                </FieldLabel>
                {pricingPreview && (
                  <button
                    type="button"
                    onClick={() =>
                      setForm({ ...form, paidAmount: pricingPreview.totalPrice })
                    }
                    className="text-[10px] font-semibold text-blue-600 hover:underline"
                  >
                    Isi Lunas ({formatRupiah(pricingPreview.totalPrice)})
                  </button>
                )}
              </div>
              <Input
                type="number"
                min={0}
                value={form.paidAmount}
                onChange={(e) =>
                  setForm({ ...form, paidAmount: Number(e.target.value) })
                }
              />
            </div>

            <div>
              <FieldLabel>Metode Pembayaran</FieldLabel>
              <SelectField
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm({
                    ...form,
                    paymentMethod: e.target.value as
                      | "TRANSFER"
                      | "TUNAI"
                      | "QRIS",
                  })
                }
              >
                <option value="TRANSFER">Transfer Bank (BCA / Mandiri)</option>
                <option value="QRIS">QRIS Artha Rent</option>
                <option value="TUNAI">Tunai di Kantor</option>
              </SelectField>
            </div>

            <div className="sm:col-span-2">
              <FieldLabel>Catatan Khusus</FieldLabel>
              <Textarea
                rows={2}
                placeholder="Catatan tambahan kondisi BBM, tujuan luar kota, dll."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          {/* Automatic Calculation Box */}
          {pricingPreview && (
            <div className="rounded-2xl bg-muted/60 border border-border p-4 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">
                  Durasi & Skema Harga ({pricingPreview.billingLabel})
                </span>
                <span className="font-semibold">
                  {formatRupiah(pricingPreview.basePrice)}
                </span>
              </div>
              {pricingPreview.driverCost > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Jasa Sopir</span>
                  <span className="font-semibold">
                    {formatRupiah(pricingPreview.driverCost)}
                  </span>
                </div>
              )}
              {pricingPreview.deliveryFee > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">
                    Biaya Antar-Jemput
                  </span>
                  <span className="font-semibold">
                    {formatRupiah(pricingPreview.deliveryFee)}
                  </span>
                </div>
              )}
              {pricingPreview.discount > 0 && (
                <div className="flex items-center justify-between text-emerald-600">
                  <span>Potongan Diskon</span>
                  <span>- {formatRupiah(pricingPreview.discount)}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2 border-t border-border text-sm font-bold">
                <span>Total Biaya Sewa</span>
                <span className="text-blue-600 dark:text-blue-400 text-base">
                  {formatRupiah(pricingPreview.totalPrice)}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                submitting ||
                !liveAvailability.ok ||
                Boolean(selectedCustomer?.isBlacklisted)
              }
            >
              <UserCheck className="h-4 w-4" />
              {submitting ? "Memproses..." : "Simpan Transaksi Sewa"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Return & Overtime / Fine Settlement Modal */}
      <Modal
        open={Boolean(returnBooking)}
        onOpenChange={(o) => !o && setReturnBooking(null)}
        title={
          returnBooking
            ? `Pengembalian Unit — ${returnBooking.bookingCode}`
            : "Pengembalian Unit"
        }
        description="Hitung biaya overtime / denda keterlambatan (jika ada), perbarui KM unit, dan selesaikan pelunasan."
        maxWidthClass="max-w-lg"
      >
        {returnBooking && (
          <form onSubmit={handleCompleteReturn} className="space-y-4">
            <div className="rounded-xl bg-muted/50 p-3.5 text-xs space-y-1">
              <p className="font-semibold text-sm">
                {returnBooking.vehicleUnitCode} • {returnBooking.vehicleName} (
                {returnBooking.vehiclePlate})
              </p>
              <p className="text-muted-foreground">
                Penyewa: {returnBooking.customerName} • Jadwal Kembali:{" "}
                {formatDateTimeID(returnBooking.endDate)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <FieldLabel>Biaya Overtime Jam Lebih (Rp)</FieldLabel>
                <Input
                  type="number"
                  min={0}
                  step={10000}
                  value={returnForm.overtimeFee}
                  onChange={(e) =>
                    setReturnForm({
                      ...returnForm,
                      overtimeFee: Number(e.target.value),
                    })
                  }
                />
              </div>

              <div>
                <FieldLabel>Denda Keterlambatan / Lecet (Rp)</FieldLabel>
                <Input
                  type="number"
                  min={0}
                  step={10000}
                  value={returnForm.lateFine}
                  onChange={(e) =>
                    setReturnForm({
                      ...returnForm,
                      lateFine: Number(e.target.value),
                    })
                  }
                />
              </div>

              <div>
                <FieldLabel>Odometer Saat Kembali (KM)</FieldLabel>
                <Input
                  type="number"
                  min={returnBooking.vehicleOdometer}
                  value={returnForm.returnOdometer}
                  onChange={(e) =>
                    setReturnForm({
                      ...returnForm,
                      returnOdometer: Number(e.target.value),
                    })
                  }
                />
              </div>

              <div>
                <FieldLabel>Metode Pelunasan</FieldLabel>
                <SelectField
                  value={returnForm.paymentMethod}
                  onChange={(e) =>
                    setReturnForm({
                      ...returnForm,
                      paymentMethod: e.target.value as
                        | "TRANSFER"
                        | "TUNAI"
                        | "QRIS",
                    })
                  }
                >
                  <option value="TRANSFER">Transfer Bank</option>
                  <option value="QRIS">QRIS</option>
                  <option value="TUNAI">Tunai</option>
                </SelectField>
              </div>

              <div className="sm:col-span-2">
                <FieldLabel>Catatan Pengembalian Unit</FieldLabel>
                <Input
                  placeholder="Contoh: BBM kembali penuh, bodi aman tanpa baret..."
                  value={returnForm.notes}
                  onChange={(e) =>
                    setReturnForm({ ...returnForm, notes: e.target.value })
                  }
                />
              </div>
            </div>

            {/* Final Settlement Summary */}
            {(() => {
              const updatedTotal = Math.max(
                0,
                returnBooking.basePrice +
                  returnBooking.driverCost +
                  returnBooking.deliveryFee +
                  (Number(returnForm.overtimeFee) || 0) +
                  (Number(returnForm.lateFine) || 0) -
                  returnBooking.discount
              );
              const dueNow = Math.max(
                0,
                updatedTotal - returnBooking.paidAmount
              );

              return (
                <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Total Akhir Sewa + Tambahan</span>
                    <strong>{formatRupiah(updatedTotal)}</strong>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Sudah Dibayar Sebelumnya</span>
                    <span>{formatRupiah(returnBooking.paidAmount)}</span>
                  </div>
                  <div className="flex justify-between pt-1.5 border-t border-border text-sm font-bold">
                    <span>Sisa Tagihan Saat Pengembalian</span>
                    <span className="text-blue-600 dark:text-blue-400">
                      {formatRupiah(dueNow)}
                    </span>
                  </div>

                  {dueNow > 0 && (
                    <label className="inline-flex items-center gap-2 pt-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={returnForm.settleRemainingPayment}
                        onChange={(e) =>
                          setReturnForm({
                            ...returnForm,
                            settleRemainingPayment: e.target.checked,
                          })
                        }
                      />
                      <span>
                        Tandai sisa tagihan <strong>LUNAS</strong> & catat ke
                        Pemasukan Kas otomatis
                      </span>
                    </label>
                  )}
                </div>
              );
            })()}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setReturnBooking(null)}>
                Batal
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Memproses..." : "Selesaikan Sewa & Kembalikan Unit"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
