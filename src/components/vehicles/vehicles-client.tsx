"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bike,
  Car,
  Edit3,
  Gauge,
  History,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Wrench,
} from "lucide-react";
import {
  addServiceRecordAction,
  createVehicleAction,
  deleteVehicleAction,
  updateVehicleAction,
  type VehicleInput,
} from "@/app/actions/vehicles";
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
import { MAX_FLEET_UNITS, formatDateID, formatRupiah } from "@/lib/utils";

export interface SerializedServiceRecord {
  id: string;
  serviceDate: string;
  serviceType: string;
  description: string;
  workshop: string | null;
  odometer: number | null;
  cost: number;
  nextDueDate: string | null;
}

export interface SerializedVehicle {
  id: string;
  unitNumber: number;
  unitCode: string;
  name: string;
  brand: string;
  category: string;
  plateNumber: string;
  year: number;
  color: string;
  transmission: string;
  seats: number;
  rate12h: number;
  rate24h: number;
  driverFeePerDay: number;
  status: string;
  odometer: number;
  stnkExpiry: string;
  taxExpiry: string;
  nextServiceDate: string | null;
  nextOilChangeKm: number | null;
  notes: string | null;
  serviceRecords: SerializedServiceRecord[];
}

function toDateInputValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function VehiclesClient({
  vehicles,
}: {
  vehicles: SerializedVehicle[];
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");

  const [limitAlertOpen, setLimitAlertOpen] = React.useState(false);
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingVehicle, setEditingVehicle] =
    React.useState<SerializedVehicle | null>(null);
  const [serviceModalVehicle, setServiceModalVehicle] =
    React.useState<SerializedVehicle | null>(null);

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const isFleetFull = vehicles.length >= MAX_FLEET_UNITS;

  // Vehicle Form State
  const defaultNextYear = React.useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return toDateInputValue(d.toISOString());
  }, []);

  const [formState, setFormState] = React.useState<VehicleInput>({
    name: "",
    brand: "Toyota",
    category: "MOBIL",
    plateNumber: "",
    year: 2024,
    color: "Hitam",
    transmission: "Automatic",
    seats: 7,
    rate12h: 300000,
    rate24h: 450000,
    driverFeePerDay: 200000,
    status: "AVAILABLE",
    odometer: 10000,
    stnkExpiry: defaultNextYear,
    taxExpiry: defaultNextYear,
    nextServiceDate: "",
    nextOilChangeKm: 15000,
    notes: "",
  });

  // Service Record Form State
  const [srvForm, setSrvForm] = React.useState({
    serviceDate: toDateInputValue(new Date().toISOString()),
    serviceType: "SERVIS_RUTIN",
    description: "",
    workshop: "",
    odometer: "",
    cost: "",
    nextDueDate: "",
    newTaxExpiry: "",
    newStnkExpiry: "",
    setVehicleStatus: "AVAILABLE" as "AVAILABLE" | "MAINTENANCE",
    recordToFinance: true,
    paymentMethod: "TRANSFER" as "TRANSFER" | "TUNAI" | "QRIS",
  });

  const openAddModal = () => {
    setErrorMsg(null);
    if (isFleetFull) {
      setLimitAlertOpen(true);
      return;
    }
    setEditingVehicle(null);
    setFormState({
      name: "",
      brand: "Toyota",
      category: "MOBIL",
      plateNumber: "",
      year: new Date().getFullYear(),
      color: "Putih",
      transmission: "Automatic",
      seats: 7,
      rate12h: 300000,
      rate24h: 450000,
      driverFeePerDay: 200000,
      status: "AVAILABLE",
      odometer: 0,
      stnkExpiry: defaultNextYear,
      taxExpiry: defaultNextYear,
      nextServiceDate: "",
      nextOilChangeKm: 5000,
      notes: "",
    });
    setFormOpen(true);
  };

  const openEditModal = (v: SerializedVehicle) => {
    setErrorMsg(null);
    setEditingVehicle(v);
    setFormState({
      name: v.name,
      brand: v.brand,
      category: v.category as "MOBIL" | "MOTOR",
      plateNumber: v.plateNumber,
      year: v.year,
      color: v.color,
      transmission: v.transmission as "Automatic" | "Manual",
      seats: v.seats,
      rate12h: v.rate12h,
      rate24h: v.rate24h,
      driverFeePerDay: v.driverFeePerDay,
      status: v.status as "AVAILABLE" | "RENTED" | "MAINTENANCE",
      odometer: v.odometer,
      stnkExpiry: toDateInputValue(v.stnkExpiry),
      taxExpiry: toDateInputValue(v.taxExpiry),
      nextServiceDate: toDateInputValue(v.nextServiceDate),
      nextOilChangeKm: v.nextOilChangeKm ?? undefined,
      notes: v.notes ?? "",
    });
    setFormOpen(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const res = editingVehicle
      ? await updateVehicleAction(editingVehicle.id, formState)
      : await createVehicleAction(formState);

    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Terjadi kesalahan.");
      return;
    }
    setFormOpen(false);
    router.refresh();
  };

  const handleDeleteVehicle = async (v: SerializedVehicle) => {
    const confirmed = window.confirm(
      `Hapus ${v.unitCode} - ${v.name} (${v.plateNumber}) dari daftar 10 armada Artha Rent?`
    );
    if (!confirmed) return;

    const res = await deleteVehicleAction(v.id);
    if (!res.ok) {
      window.alert(res.error);
      return;
    }
    router.refresh();
  };

  const handleAddServiceRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serviceModalVehicle) return;
    setSubmitting(true);
    setErrorMsg(null);

    const res = await addServiceRecordAction({
      vehicleId: serviceModalVehicle.id,
      serviceDate: srvForm.serviceDate,
      serviceType: srvForm.serviceType,
      description: srvForm.description,
      workshop: srvForm.workshop || undefined,
      odometer: srvForm.odometer ? Number(srvForm.odometer) : undefined,
      cost: Number(srvForm.cost) || 0,
      nextDueDate: srvForm.nextDueDate || undefined,
      newTaxExpiry: srvForm.newTaxExpiry || undefined,
      newStnkExpiry: srvForm.newStnkExpiry || undefined,
      setVehicleStatus: srvForm.setVehicleStatus,
      recordToFinance: srvForm.recordToFinance,
      paymentMethod: srvForm.paymentMethod,
    });

    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Gagal menambah catatan servis.");
      return;
    }

    setSrvForm({
      ...srvForm,
      description: "",
      workshop: "",
      cost: "",
      nextDueDate: "",
      newTaxExpiry: "",
      newStnkExpiry: "",
    });
    setServiceModalVehicle(null);
    router.refresh();
  };

  // Sync updated service modal vehicle if props update
  const filteredVehicles = vehicles.filter((v) => {
    const matchesSearch =
      v.name.toLowerCase().includes(search.toLowerCase()) ||
      v.plateNumber.toLowerCase().includes(search.toLowerCase()) ||
      v.unitCode.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || v.status === statusFilter;
    const matchesCat =
      categoryFilter === "ALL" || v.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCat;
  });

  return (
    <div className="space-y-6">
      {/* Header & Fleet Limit Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Manajemen Armada (Maks. {MAX_FLEET_UNITS} Unit)
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola tarif 12 jam & 24 jam, status unit, masa berlaku pajak/STNK, serta riwayat servis & ganti oli.
          </p>
        </div>

        <Button
          onClick={openAddModal}
          variant={isFleetFull ? "outline" : "primary"}
        >
          {isFleetFull ? (
            <>
              <Lock className="h-4 w-4 text-amber-500" />
              Kuota Penuh ({vehicles.length}/{MAX_FLEET_UNITS} Unit)
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              Tambah Unit ({vehicles.length}/{MAX_FLEET_UNITS})
            </>
          )}
        </Button>
      </div>

      {/* Capacity Bar */}
      <Card className="p-4 bg-muted/30">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-blue-600/10 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">
                Kapasitas Armada Aktif: {vehicles.length} dari {MAX_FLEET_UNITS}{" "}
                Kendaraan
              </p>
              <p className="text-xs text-muted-foreground">
                {isFleetFull
                  ? "Batas maksimal 10 kendaraan telah tercapai. Untuk menambah unit baru, hapus/remajakan salah satu unit lama terlebih dahulu."
                  : `Tersedia ${
                      MAX_FLEET_UNITS - vehicles.length
                    } slot armada kosong yang dapat ditambahkan.`}
              </p>
            </div>
          </div>
          <div className="w-full sm:w-48">
            <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isFleetFull ? "bg-amber-500" : "bg-blue-600"
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    (vehicles.length / MAX_FLEET_UNITS) * 100
                  )}%`,
                }}
              />
            </div>
          </div>
        </div>
      </Card>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="h-4 w-4 text-muted-foreground absolute left-3.5 top-3" />
          <Input
            placeholder="Cari nama unit, kode UNIT-01, atau plat nomor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <SelectField
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="ALL">Semua Status Armada</option>
          <option value="AVAILABLE">Available (Tersedia)</option>
          <option value="RENTED">Rented (Sedang Disewa)</option>
          <option value="MAINTENANCE">Maintenance (Bengkel)</option>
        </SelectField>
        <SelectField
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
        >
          <option value="ALL">Semua Jenis (Mobil & Motor)</option>
          <option value="MOBIL">Mobil</option>
          <option value="MOTOR">Motor</option>
        </SelectField>
      </div>

      {/* Fleet Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredVehicles.map((v) => {
          const taxDaysLeft = Math.ceil(
            (new Date(v.taxExpiry).getTime() - Date.now()) /
              (1000 * 60 * 60 * 24)
          );

          return (
            <Card key={v.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                {/* Top Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 px-2 py-0.5 text-xs font-bold">
                      {v.unitCode}
                    </span>
                    <Badge tone="neutral">
                      {v.category === "MOTOR" ? (
                        <Bike className="h-3 w-3" />
                      ) : (
                        <Car className="h-3 w-3" />
                      )}
                      {v.category}
                    </Badge>
                  </div>

                  <Badge
                    tone={
                      v.status === "AVAILABLE"
                        ? "success"
                        : v.status === "RENTED"
                        ? "info"
                        : "warning"
                    }
                  >
                    {v.status === "AVAILABLE"
                      ? "Available"
                      : v.status === "RENTED"
                      ? "Rented"
                      : "Maintenance"}
                  </Badge>
                </div>

                {/* Title & Plate */}
                <div>
                  <h3 className="font-bold text-base leading-snug">{v.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Plat:{" "}
                    <strong className="font-mono text-foreground">
                      {v.plateNumber}
                    </strong>{" "}
                    • {v.year} • {v.color} • {v.transmission}
                  </p>
                </div>

                {/* Pricing Box */}
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-3 text-xs">
                  <div>
                    <span className="text-muted-foreground block">
                      Paket 12 Jam
                    </span>
                    <strong className="text-sm text-foreground">
                      {formatRupiah(v.rate12h)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-muted-foreground block">
                      Paket 24 Jam
                    </span>
                    <strong className="text-sm text-blue-600 dark:text-blue-400">
                      {formatRupiah(v.rate24h)}
                    </strong>
                  </div>
                </div>

                {/* Specs & Tax / Service Info */}
                <div className="space-y-1.5 text-xs border-t border-border pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground inline-flex items-center gap-1">
                      <Gauge className="h-3.5 w-3.5" /> Odometer
                    </span>
                    <span className="font-medium">
                      {v.odometer.toLocaleString("id-ID")} KM
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Pajak / STNK
                    </span>
                    <span
                      className={
                        taxDaysLeft <= 30
                          ? "font-semibold text-rose-600 dark:text-rose-400"
                          : "font-medium"
                      }
                    >
                      {formatDateID(v.taxExpiry)} / {formatDateID(v.stnkExpiry)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      Servis Berikutnya
                    </span>
                    <span className="font-medium">
                      {v.nextServiceDate
                        ? formatDateID(v.nextServiceDate)
                        : "Belum dijadwalkan"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    setErrorMsg(null);
                    setSrvForm((prev) => ({
                      ...prev,
                      odometer: String(v.odometer),
                      setVehicleStatus:
                        v.status === "MAINTENANCE"
                          ? "MAINTENANCE"
                          : "AVAILABLE",
                    }));
                    setServiceModalVehicle(v);
                  }}
                >
                  <History className="h-3.5 w-3.5" />
                  Servis & Pajak ({v.serviceRecords.length})
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => openEditModal(v)}
                  title="Edit Kendaraan"
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => handleDeleteVehicle(v)}
                  title="Hapus Kendaraan"
                  className="text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* 10-Unit Capacity Reached Validation Alert Modal */}
      <Modal
        open={limitAlertOpen}
        onOpenChange={setLimitAlertOpen}
        title="Batas Maksimal 10 Kendaraan Tercapai"
        description="Validasi skala bisnis operasional Artha Rent"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs leading-relaxed space-y-1.5">
              <p className="font-semibold text-sm text-foreground">
                Armada Aktif Saat Ini: {vehicles.length} / {MAX_FLEET_UNITS} Unit
              </p>
              <p className="text-muted-foreground">
                Sesuai kebijakan bisnis <strong>Artha Rent</strong>, sistem membatasi pengelolaan tepat maksimal{" "}
                <strong>10 unit kendaraan aktif</strong> agar fokus pengawasan harian tetap optimal.
              </p>
              <p className="text-muted-foreground">
                Jika Anda ingin meremajakan/mengganti armada dengan unit baru, silakan hapus unit lama yang sudah tidak beroperasi terlebih dahulu.
              </p>
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setLimitAlertOpen(false)}>Mengerti</Button>
          </div>
        </div>
      </Modal>

      {/* Add / Edit Vehicle Modal */}
      <Modal
        open={formOpen}
        onOpenChange={setFormOpen}
        title={
          editingVehicle
            ? `Edit ${editingVehicle.unitCode} — ${editingVehicle.name}`
            : `Tambah Unit Kendaraan Baru (Slot ${vehicles.length + 1}/10)`
        }
        description="Isi spesifikasi, tarif sewa 12 jam & 24 jam, serta jadwal pajak/STNK kendaraan."
      >
        <form onSubmit={handleSaveVehicle} className="space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-600 dark:text-rose-400 font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <FieldLabel>Nama / Tipe Kendaraan *</FieldLabel>
              <Input
                required
                placeholder="Contoh: Toyota Avanza 1.5 G CVT"
                value={formState.name}
                onChange={(e) =>
                  setFormState({ ...formState, name: e.target.value })
                }
              />
            </div>
            <div>
              <FieldLabel>Merek Pabrikan *</FieldLabel>
              <Input
                required
                placeholder="Toyota / Honda / Yamaha"
                value={formState.brand}
                onChange={(e) =>
                  setFormState({ ...formState, brand: e.target.value })
                }
              />
            </div>

            <div>
              <FieldLabel>Kategori Unit *</FieldLabel>
              <SelectField
                value={formState.category}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    category: e.target.value as "MOBIL" | "MOTOR",
                    seats: e.target.value === "MOTOR" ? 2 : 7,
                  })
                }
              >
                <option value="MOBIL">Mobil</option>
                <option value="MOTOR">Motor</option>
              </SelectField>
            </div>

            <div>
              <FieldLabel>Plat Nomor *</FieldLabel>
              <Input
                required
                placeholder="B 1234 ART"
                value={formState.plateNumber}
                onChange={(e) =>
                  setFormState({ ...formState, plateNumber: e.target.value })
                }
              />
            </div>

            <div>
              <FieldLabel>Tahun Perakitan *</FieldLabel>
              <Input
                type="number"
                required
                min={2010}
                max={2030}
                value={formState.year}
                onChange={(e) =>
                  setFormState({ ...formState, year: Number(e.target.value) })
                }
              />
            </div>

            <div>
              <FieldLabel>Warna Kendaraan *</FieldLabel>
              <Input
                required
                value={formState.color}
                onChange={(e) =>
                  setFormState({ ...formState, color: e.target.value })
                }
              />
            </div>

            <div>
              <FieldLabel>Transmisi *</FieldLabel>
              <SelectField
                value={formState.transmission}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    transmission: e.target.value as "Automatic" | "Manual",
                  })
                }
              >
                <option value="Automatic">Automatic (AT / CVT)</option>
                <option value="Manual">Manual (MT)</option>
              </SelectField>
            </div>

            <div>
              <FieldLabel>Status Operasional *</FieldLabel>
              <SelectField
                value={formState.status}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    status: e.target.value as
                      | "AVAILABLE"
                      | "RENTED"
                      | "MAINTENANCE",
                  })
                }
              >
                <option value="AVAILABLE">Available (Siap Jalan)</option>
                <option value="RENTED">Rented (Sedang Disewa)</option>
                <option value="MAINTENANCE">Maintenance (Servis/Bengkel)</option>
              </SelectField>
            </div>

            <div>
              <FieldLabel>Harga Sewa per 12 Jam (Rp) *</FieldLabel>
              <Input
                type="number"
                required
                min={0}
                step={5000}
                value={formState.rate12h}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    rate12h: Number(e.target.value),
                  })
                }
              />
            </div>

            <div>
              <FieldLabel>Harga Sewa per 24 Jam (Rp) *</FieldLabel>
              <Input
                type="number"
                required
                min={0}
                step={5000}
                value={formState.rate24h}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    rate24h: Number(e.target.value),
                  })
                }
              />
            </div>

            <div>
              <FieldLabel>Jasa Sopir per Hari (Rp)</FieldLabel>
              <Input
                type="number"
                min={0}
                step={5000}
                value={formState.driverFeePerDay}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    driverFeePerDay: Number(e.target.value),
                  })
                }
              />
            </div>

            <div>
              <FieldLabel>Odometer Saat Ini (KM)</FieldLabel>
              <Input
                type="number"
                min={0}
                value={formState.odometer}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    odometer: Number(e.target.value),
                  })
                }
              />
            </div>

            <div>
              <FieldLabel>Masa Berlaku Pajak Tahunan *</FieldLabel>
              <Input
                type="date"
                required
                value={formState.taxExpiry}
                onChange={(e) =>
                  setFormState({ ...formState, taxExpiry: e.target.value })
                }
              />
            </div>

            <div>
              <FieldLabel>Masa Berlaku STNK 5 Tahunan *</FieldLabel>
              <Input
                type="date"
                required
                value={formState.stnkExpiry}
                onChange={(e) =>
                  setFormState({ ...formState, stnkExpiry: e.target.value })
                }
              />
            </div>

            <div className="sm:col-span-2">
              <FieldLabel>Jadwal Servis / Ganti Oli Berikutnya</FieldLabel>
              <Input
                type="date"
                value={formState.nextServiceDate || ""}
                onChange={(e) =>
                  setFormState({
                    ...formState,
                    nextServiceDate: e.target.value,
                  })
                }
              />
            </div>

            <div className="sm:col-span-2">
              <FieldLabel>Catatan Kondisi / Kelengkapan Unit</FieldLabel>
              <Textarea
                rows={2}
                placeholder="Contoh: E-Toll tersedia, kaca film V-Kool, atau termasuk 2 helm SNI..."
                value={formState.notes || ""}
                onChange={(e) =>
                  setFormState({ ...formState, notes: e.target.value })
                }
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Menyimpan..."
                : editingVehicle
                ? "Simpan Perubahan"
                : "Tambahkan ke Armada"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Service History, Oil Change & Tax/STNK Modal */}
      <Modal
        open={Boolean(serviceModalVehicle)}
        onOpenChange={(o) => !o && setServiceModalVehicle(null)}
        title={
          serviceModalVehicle
            ? `Riwayat Servis, Oli & Pajak — ${serviceModalVehicle.unitCode} (${serviceModalVehicle.plateNumber})`
            : "Riwayat Perawatan"
        }
        description="Catat perawatan berkala, ganti oli, atau perpanjangan pajak/STNK dan sinkronkan langsung ke pengeluaran kas."
        maxWidthClass="max-w-3xl"
      >
        {serviceModalVehicle && (
          <div className="space-y-6">
            {/* Summary Banner */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-xl bg-muted/50 p-3.5 text-xs">
              <div>
                <span className="text-muted-foreground block">
                  Jatuh Tempo Pajak Tahunan
                </span>
                <strong className="text-sm">
                  {formatDateID(serviceModalVehicle.taxExpiry)}
                </strong>
              </div>
              <div>
                <span className="text-muted-foreground block">
                  Masa Berlaku STNK
                </span>
                <strong className="text-sm">
                  {formatDateID(serviceModalVehicle.stnkExpiry)}
                </strong>
              </div>
              <div>
                <span className="text-muted-foreground block">
                  Jadwal Servis Berikutnya
                </span>
                <strong className="text-sm">
                  {serviceModalVehicle.nextServiceDate
                    ? formatDateID(serviceModalVehicle.nextServiceDate)
                    : "Belum diatur"}
                </strong>
              </div>
            </div>

            {/* Add New Service Form */}
            <form
              onSubmit={handleAddServiceRecord}
              className="rounded-xl border border-border p-4 space-y-3.5 bg-background/50"
            >
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Wrench className="h-4 w-4 text-blue-600" />
                <span>Tambah Catatan Servis / Ganti Oli / Pajak Baru</span>
              </div>

              {errorMsg && (
                <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <FieldLabel>Tanggal Pengerjaan *</FieldLabel>
                  <Input
                    type="date"
                    required
                    value={srvForm.serviceDate}
                    onChange={(e) =>
                      setSrvForm({ ...srvForm, serviceDate: e.target.value })
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Kategori Perawatan *</FieldLabel>
                  <SelectField
                    value={srvForm.serviceType}
                    onChange={(e) =>
                      setSrvForm({ ...srvForm, serviceType: e.target.value })
                    }
                  >
                    <option value="SERVIS_RUTIN">Servis Berkala</option>
                    <option value="GANTI_OLI">Ganti Oli Mesin/Transmisi</option>
                    <option value="PAJAK_STNK">Perpanjangan Pajak / STNK</option>
                    <option value="PERBAIKAN">Perbaikan Komponen / AC</option>
                    <option value="BAN_REM">Ban, Kampas Rem & Kaki-kaki</option>
                  </SelectField>
                </div>
                <div>
                  <FieldLabel>Biaya (Rp) *</FieldLabel>
                  <Input
                    type="number"
                    required
                    min={0}
                    placeholder="750000"
                    value={srvForm.cost}
                    onChange={(e) =>
                      setSrvForm({ ...srvForm, cost: e.target.value })
                    }
                  />
                </div>

                <div className="sm:col-span-2">
                  <FieldLabel>Rincian Pekerjaan / Catatan *</FieldLabel>
                  <Input
                    required
                    placeholder="Contoh: Ganti oli full synthetic + filter oli..."
                    value={srvForm.description}
                    onChange={(e) =>
                      setSrvForm({ ...srvForm, description: e.target.value })
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Nama Bengkel / Samsat</FieldLabel>
                  <Input
                    placeholder="Auto2000 / Bengkel Resmi"
                    value={srvForm.workshop}
                    onChange={(e) =>
                      setSrvForm({ ...srvForm, workshop: e.target.value })
                    }
                  />
                </div>

                <div>
                  <FieldLabel>Odometer Saat Servis (KM)</FieldLabel>
                  <Input
                    type="number"
                    value={srvForm.odometer}
                    onChange={(e) =>
                      setSrvForm({ ...srvForm, odometer: e.target.value })
                    }
                  />
                </div>

                {srvForm.serviceType === "PAJAK_STNK" ? (
                  <>
                    <div>
                      <FieldLabel>Perbarui Pajak Tahunan Baru</FieldLabel>
                      <Input
                        type="date"
                        value={srvForm.newTaxExpiry}
                        onChange={(e) =>
                          setSrvForm({
                            ...srvForm,
                            newTaxExpiry: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <FieldLabel>Perbarui STNK 5Thn (Opsional)</FieldLabel>
                      <Input
                        type="date"
                        value={srvForm.newStnkExpiry}
                        onChange={(e) =>
                          setSrvForm({
                            ...srvForm,
                            newStnkExpiry: e.target.value,
                          })
                        }
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <FieldLabel>Jadwal Servis Berikutnya</FieldLabel>
                      <Input
                        type="date"
                        value={srvForm.nextDueDate}
                        onChange={(e) =>
                          setSrvForm({
                            ...srvForm,
                            nextDueDate: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div>
                      <FieldLabel>Set Status Unit Setelah Ini</FieldLabel>
                      <SelectField
                        value={srvForm.setVehicleStatus}
                        onChange={(e) =>
                          setSrvForm({
                            ...srvForm,
                            setVehicleStatus: e.target.value as
                              | "AVAILABLE"
                              | "MAINTENANCE",
                          })
                        }
                      >
                        <option value="AVAILABLE">Available (Selesai Servis)</option>
                        <option value="MAINTENANCE">
                          Maintenance (Masih Menginap)
                        </option>
                      </SelectField>
                    </div>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={srvForm.recordToFinance}
                    onChange={(e) =>
                      setSrvForm({
                        ...srvForm,
                        recordToFinance: e.target.checked,
                      })
                    }
                    className="rounded border-border"
                  />
                  <span>
                    Catat otomatis biaya ke <strong>Pengeluaran Kas</strong>
                  </span>
                </label>

                <Button type="submit" size="sm" disabled={submitting}>
                  {submitting ? "Menyimpan..." : "Simpan Riwayat"}
                </Button>
              </div>
            </form>

            {/* Historical Records List */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Daftar Riwayat Perawatan ({serviceModalVehicle.serviceRecords.length})
              </h4>
              {serviceModalVehicle.serviceRecords.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center border border-dashed border-border rounded-xl">
                  Belum ada catatan riwayat servis pada unit ini.
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {serviceModalVehicle.serviceRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl border border-border p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <Badge tone="info">
                            {rec.serviceType.replace("_", " ")}
                          </Badge>
                          <span className="font-semibold text-foreground">
                            {rec.description}
                          </span>
                        </div>
                        <p className="text-muted-foreground">
                          {formatDateID(rec.serviceDate)}
                          {rec.workshop ? ` • ${rec.workshop}` : ""}
                          {rec.odometer
                            ? ` • ${rec.odometer.toLocaleString("id-ID")} KM`
                            : ""}
                        </p>
                      </div>
                      <span className="font-bold text-rose-600 dark:text-rose-400 shrink-0">
                        {formatRupiah(rec.cost)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
