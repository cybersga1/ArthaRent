"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  Edit3,
  MessageCircle,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
} from "lucide-react";
import {
  createCustomerAction,
  deleteCustomerAction,
  toggleBlacklistAction,
  updateCustomerAction,
  type CustomerInput,
} from "@/app/actions/customers";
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
  createWhatsAppUrl,
  formatDateTimeID,
  formatRupiah,
} from "@/lib/utils";

export interface SerializedCustomer {
  id: string;
  name: string;
  phone: string;
  address: string;
  ktpNumber: string;
  simNumber: string | null;
  verificationStatus: string;
  isBlacklisted: boolean;
  blacklistReason: string | null;
  notes: string | null;
  totalBookings: number;
  activeBooking: {
    bookingCode: string;
    vehicleName: string;
    vehiclePlate: string;
    endDate: string;
    totalPrice: number;
    paidAmount: number;
  } | null;
}

export function CustomersClient({
  customers,
}: {
  customers: SerializedCustomer[];
}) {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [filterTab, setFilterTab] = React.useState("ALL");

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingCustomer, setEditingCustomer] =
    React.useState<SerializedCustomer | null>(null);
  const [blacklistTarget, setBlacklistTarget] =
    React.useState<SerializedCustomer | null>(null);
  const [blacklistReasonInput, setBlacklistReasonInput] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [form, setForm] = React.useState<CustomerInput>({
    name: "",
    phone: "",
    address: "",
    ktpNumber: "",
    simNumber: "",
    verificationStatus: "VERIFIED",
    isBlacklisted: false,
    blacklistReason: "",
    notes: "",
  });

  const openAdd = () => {
    setErrorMsg(null);
    setEditingCustomer(null);
    setForm({
      name: "",
      phone: "",
      address: "",
      ktpNumber: "",
      simNumber: "",
      verificationStatus: "VERIFIED",
      isBlacklisted: false,
      blacklistReason: "",
      notes: "",
    });
    setModalOpen(true);
  };

  const openEdit = (c: SerializedCustomer) => {
    setErrorMsg(null);
    setEditingCustomer(c);
    setForm({
      name: c.name,
      phone: c.phone,
      address: c.address,
      ktpNumber: c.ktpNumber,
      simNumber: c.simNumber || "",
      verificationStatus: c.verificationStatus as
        | "VERIFIED"
        | "PENDING"
        | "UNVERIFIED",
      isBlacklisted: c.isBlacklisted,
      blacklistReason: c.blacklistReason || "",
      notes: c.notes || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    const res = editingCustomer
      ? await updateCustomerAction(editingCustomer.id, form)
      : await createCustomerAction(form);

    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || "Gagal menyimpan pelanggan.");
      return;
    }
    setModalOpen(false);
    router.refresh();
  };

  const handleConfirmBlacklist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blacklistTarget) return;
    setSubmitting(true);

    const nextState = !blacklistTarget.isBlacklisted;
    const res = await toggleBlacklistAction(
      blacklistTarget.id,
      nextState,
      blacklistReasonInput
    );

    setSubmitting(false);
    if (!res.ok) {
      window.alert(res.error);
      return;
    }
    setBlacklistTarget(null);
    router.refresh();
  };

  const handleDelete = async (c: SerializedCustomer) => {
    if (!window.confirm(`Hapus data pelanggan ${c.name}?`)) return;
    const res = await deleteCustomerAction(c.id);
    if (!res.ok) {
      window.alert(res.error);
      return;
    }
    router.refresh();
  };

  const filtered = customers.filter((c) => {
    const q = search.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      c.ktpNumber.includes(q) ||
      c.address.toLowerCase().includes(q);

    if (filterTab === "VERIFIED")
      return matchesSearch && c.verificationStatus === "VERIFIED" && !c.isBlacklisted;
    if (filterTab === "PENDING")
      return matchesSearch && c.verificationStatus !== "VERIFIED" && !c.isBlacklisted;
    if (filterTab === "BLACKLIST") return matchesSearch && c.isBlacklisted;
    return matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Database Pelanggan (CRM Penyewa)
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola data KTP/SIM penyewa, status verifikasi, daftar hitam (blacklist), dan pintasan pesan WhatsApp.
          </p>
        </div>

        <Button onClick={openAdd}>
          <Plus className="h-4 w-4" />
          Tambah Pelanggan
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "ALL", label: `Semua (${customers.length})` },
            {
              id: "VERIFIED",
              label: `Terverifikasi (${
                customers.filter(
                  (c) => c.verificationStatus === "VERIFIED" && !c.isBlacklisted
                ).length
              })`,
            },
            {
              id: "PENDING",
              label: `Perlu Verifikasi (${
                customers.filter(
                  (c) => c.verificationStatus !== "VERIFIED" && !c.isBlacklisted
                ).length
              })`,
            },
            {
              id: "BLACKLIST",
              label: `Blacklist (${
                customers.filter((c) => c.isBlacklisted).length
              })`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                filterTab === tab.id
                  ? "bg-blue-600 text-white"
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
            placeholder="Cari nama, WA, NIK KTP..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Customer Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((c) => {
          const active = c.activeBooking;
          const remaining = active
            ? Math.max(0, active.totalPrice - active.paidAmount)
            : 0;

          const waMessage = active
            ? `Halo Kak ${c.name}, kami dari *Artha Rent* mengirimkan informasi sewa aktif *${active.vehicleName} (${active.vehiclePlate})* [${active.bookingCode}].\nJadwal pengembalian: *${formatDateTimeID(
                active.endDate
              )}*.\n${
                remaining > 0
                  ? `Sisa tagihan belum lunas: *${formatRupiah(remaining)}*.\n`
                  : "Status pembayaran: *LUNAS*.\n"
              }Terima kasih atas kerja samanya!`
            : `Halo Kak ${c.name}, salam hangat dari *Artha Rent*! Apabila membutuhkan unit mobil/motor untuk perjalanan Anda berikutnya, silakan hubungi kami. Terima kasih!`;

          return (
            <Card
              key={c.id}
              className={`p-5 flex flex-col justify-between gap-4 ${
                c.isBlacklisted
                  ? "border-rose-500/50 bg-rose-500/5"
                  : ""
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-base">{c.name}</h3>
                      {c.isBlacklisted ? (
                        <Badge tone="danger">
                          <Ban className="h-3 w-3" /> BLACKLIST
                        </Badge>
                      ) : c.verificationStatus === "VERIFIED" ? (
                        <Badge tone="success">
                          <CheckCircle2 className="h-3 w-3" /> Terverifikasi
                        </Badge>
                      ) : (
                        <Badge tone="warning">Pending Verifikasi</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      WA: <strong className="text-foreground">{c.phone}</strong>{" "}
                      • Total Riwayat Sewa: <strong>{c.totalBookings}x</strong>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-muted/50 p-3 text-xs space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">NIK KTP:</span>
                    <span className="font-mono font-medium">{c.ktpNumber}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-muted-foreground">No. SIM A/C:</span>
                    <span className="font-mono font-medium">
                      {c.simNumber || "-"}
                    </span>
                  </div>
                  <div className="pt-1 text-muted-foreground">{c.address}</div>
                </div>

                {c.isBlacklisted && c.blacklistReason && (
                  <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                    <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                    <div>
                      <strong>Alasan Blacklist:</strong> {c.blacklistReason}
                    </div>
                  </div>
                )}

                {c.notes && !c.isBlacklisted && (
                  <p className="text-xs text-muted-foreground italic">
                    Catatan: &ldquo;{c.notes}&rdquo;
                  </p>
                )}

                {active && (
                  <div className="rounded-xl bg-blue-500/10 border border-blue-500/25 p-3 text-xs">
                    <span className="font-semibold text-blue-700 dark:text-blue-300">
                      Sewa Aktif: {active.vehicleName} ({active.vehiclePlate})
                    </span>
                    <p className="text-muted-foreground mt-0.5">
                      Kembali: {formatDateTimeID(active.endDate)}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
                <a
                  href={createWhatsAppUrl(c.phone, waMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="success" size="sm">
                    <MessageCircle className="h-3.5 w-3.5" />
                    {active ? "WA Tagihan / Pengingat" : "Chat WhatsApp"}
                  </Button>
                </a>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant={c.isBlacklisted ? "secondary" : "outline"}
                    size="sm"
                    onClick={() => {
                      setBlacklistReasonInput(c.blacklistReason || "");
                      setBlacklistTarget(c);
                    }}
                  >
                    {c.isBlacklisted ? (
                      <>
                        <UserCheck className="h-3.5 w-3.5" /> Cabut Blacklist
                      </>
                    ) : (
                      <>
                        <Ban className="h-3.5 w-3.5 text-rose-600" /> Blacklist
                      </>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => openEdit(c)}
                    title="Edit Data"
                  >
                    <Edit3 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleDelete(c)}
                    title="Hapus Data"
                    className="text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Add / Edit Customer Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={
          editingCustomer
            ? `Edit Pelanggan — ${editingCustomer.name}`
            : "Registrasi Penyewa Baru"
        }
        description="Simpan identitas KTP/SIM dan status verifikasi penyewa Artha Rent."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-600">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <FieldLabel>Nama Lengkap (Sesuai KTP) *</FieldLabel>
              <Input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel>Nomor WhatsApp Aktif *</FieldLabel>
              <Input
                required
                placeholder="081234567890"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel>Nomor KTP (NIK 16 Digit) *</FieldLabel>
              <Input
                required
                value={form.ktpNumber}
                onChange={(e) =>
                  setForm({ ...form, ktpNumber: e.target.value })
                }
              />
            </div>
            <div>
              <FieldLabel>Nomor SIM A / SIM C</FieldLabel>
              <Input
                value={form.simNumber || ""}
                onChange={(e) =>
                  setForm({ ...form, simNumber: e.target.value })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>Alamat Domisili Lengkap *</FieldLabel>
              <Input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div>
              <FieldLabel>Status Verifikasi Dokumen</FieldLabel>
              <SelectField
                value={form.verificationStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    verificationStatus: e.target.value as
                      | "VERIFIED"
                      | "PENDING"
                      | "UNVERIFIED",
                  })
                }
              >
                <option value="VERIFIED">Verified (Dokumen Valid)</option>
                <option value="PENDING">Pending (Menunggu Cek Fisik)</option>
                <option value="UNVERIFIED">Unverified (Belum Lengkap)</option>
              </SelectField>
            </div>
            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-rose-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isBlacklisted}
                  onChange={(e) =>
                    setForm({ ...form, isBlacklisted: e.target.checked })
                  }
                />
                <span>Masukkan ke Daftar Blacklist (Penyewa Bermasalah)</span>
              </label>
            </div>

            {form.isBlacklisted && (
              <div className="sm:col-span-2">
                <FieldLabel>Alasan Blacklist *</FieldLabel>
                <Input
                  required
                  placeholder="Contoh: Terlambat tanpa kabar / merusak kendaraan..."
                  value={form.blacklistReason || ""}
                  onChange={(e) =>
                    setForm({ ...form, blacklistReason: e.target.value })
                  }
                />
              </div>
            )}

            <div className="sm:col-span-2">
              <FieldLabel>Catatan Khusus Penyewa</FieldLabel>
              <Textarea
                rows={2}
                value={form.notes || ""}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan Pelanggan"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Toggle Blacklist Modal */}
      <Modal
        open={Boolean(blacklistTarget)}
        onOpenChange={(o) => !o && setBlacklistTarget(null)}
        title={
          blacklistTarget?.isBlacklisted
            ? `Cabut Status Blacklist — ${blacklistTarget.name}`
            : `Masukkan ke Daftar Blacklist — ${blacklistTarget?.name}`
        }
        maxWidthClass="max-w-md"
      >
        {blacklistTarget && (
          <form onSubmit={handleConfirmBlacklist} className="space-y-4">
            {blacklistTarget.isBlacklisted ? (
              <p className="text-xs text-muted-foreground">
                Apakah Anda yakin ingin memulihkan status{" "}
                <strong>{blacklistTarget.name}</strong> agar dapat menyewa unit
                Artha Rent kembali?
              </p>
            ) : (
              <div>
                <FieldLabel>Catatan / Kronologi Masalah *</FieldLabel>
                <Textarea
                  required
                  placeholder="Jelaskan alasan memasukkan penyewa ke daftar hitam..."
                  value={blacklistReasonInput}
                  onChange={(e) => setBlacklistReasonInput(e.target.value)}
                />
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setBlacklistTarget(null)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant={blacklistTarget.isBlacklisted ? "primary" : "danger"}
                disabled={submitting}
              >
                {blacklistTarget.isBlacklisted
                  ? "Pulihkan Pelanggan"
                  : "Konfirmasi Blacklist"}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
