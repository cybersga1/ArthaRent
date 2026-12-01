"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Download,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  createTransactionAction,
  deleteTransactionAction,
} from "@/app/actions/finance";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldLabel, Input, SelectField } from "@/components/ui/form-fields";
import { Modal } from "@/components/ui/modal";
import { formatDateID, formatRupiah } from "@/lib/utils";

export interface MonthlyChartDatum {
  monthLabel: string;
  pemasukan: number;
  pengeluaran: number;
  labaBersih: number;
}

export interface VehicleProfitabilityDatum {
  id: string;
  unitCode: string;
  name: string;
  plateNumber: string;
  category: string;
  income: number;
  expense: number;
  netProfit: number;
}

export interface SerializedTransaction {
  id: string;
  date: string;
  type: string;
  category: string;
  amount: number;
  description: string;
  paymentMethod: string;
  vehicleId: string | null;
  vehicleLabel: string | null;
}

const EXPENSE_CATEGORIES = [
  { value: "SERVIS_OLI", label: "Servis & Ganti Oli" },
  { value: "CUCI_MOBIL", label: "Cuci Mobil & Salon" },
  { value: "PAJAK_STNK", label: "Pajak & STNK Kendaraan" },
  { value: "ASURANSI", label: "Premi Asuransi Armada" },
  { value: "BENSIN_OPERASIONAL", label: "Bensin / BBM Operasional" },
  { value: "GAJI_SOPIR", label: "Honor / Operasional Sopir" },
  { value: "OPERASIONAL_LAIN", label: "Pengeluaran Operasional Lain" },
];

const INCOME_CATEGORIES = [
  { value: "SEWA_KENDARAAN", label: "Pendapatan Sewa Kendaraan" },
  { value: "DENDA_OVERTIME", label: "Overtime & Denda Keterlambatan" },
  { value: "OPERASIONAL_LAIN", label: "Pemasukan Lainnya" },
];

export function FinanceClient({
  monthlySeries,
  vehiclePerformance,
  transactions,
  vehicles,
}: {
  monthlySeries: MonthlyChartDatum[];
  vehiclePerformance: VehicleProfitabilityDatum[];
  transactions: SerializedTransaction[];
  vehicles: { id: string; unitCode: string; name: string }[];
}) {
  const router = useRouter();
  const [typeFilter, setTypeFilter] = React.useState("ALL");
  const [unitFilter, setUnitFilter] = React.useState("ALL");
  const [modalOpen, setModalOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const todayIso = React.useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const [form, setForm] = React.useState({
    date: todayIso,
    type: "EXPENSE" as "INCOME" | "EXPENSE",
    category: "SERVIS_OLI",
    amount: "",
    description: "",
    paymentMethod: "TRANSFER" as "TRANSFER" | "TUNAI" | "QRIS",
    vehicleId: "",
  });

  const totalIncome = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((acc, t) => acc + t.amount, 0);

  const netProfit = totalIncome - totalExpense;

  const topVehicle = React.useMemo(() => {
    if (vehiclePerformance.length === 0) return null;
    return [...vehiclePerformance].sort((a, b) => b.netProfit - a.netProfit)[0];
  }, [vehiclePerformance]);

  const filteredTx = transactions.filter((t) => {
    const matchesType = typeFilter === "ALL" || t.type === typeFilter;
    const matchesUnit = unitFilter === "ALL" || t.vehicleId === unitFilter;
    return matchesType && matchesUnit;
  });

  const handleSaveTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const res = await createTransactionAction({
      date: form.date,
      type: form.type,
      category: form.category,
      amount: Number(form.amount) || 0,
      description: form.description,
      paymentMethod: form.paymentMethod,
      vehicleId: form.vehicleId || undefined,
    });

    setSubmitting(false);
    if (!res.ok) {
      window.alert(res.error);
      return;
    }

    setForm({
      ...form,
      amount: "",
      description: "",
    });
    setModalOpen(false);
    router.refresh();
  };

  const handleDeleteTx = async (id: string) => {
    if (!window.confirm("Hapus catatan arus kas ini?")) return;
    const res = await deleteTransactionAction(id);
    if (!res.ok) {
      window.alert(res.error);
      return;
    }
    router.refresh();
  };

  const handleExportCsv = () => {
    const headers = [
      "Tanggal",
      "Tipe",
      "Kategori",
      "Unit",
      "Keterangan",
      "Metode",
      "Nominal_IDR",
    ];
    const rows = filteredTx.map((t) => [
      formatDateID(t.date),
      t.type,
      t.category,
      t.vehicleLabel || "Umum",
      `"${t.description.replace(/"/g, '""')}"`,
      t.paymentMethod,
      String(t.amount),
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-keuangan-artha-rent.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Laporan Keuangan & Arus Kas Bersih
          </h1>
          <p className="text-sm text-muted-foreground">
            Evaluasi arus kas bulanan dan perbandingan profitabilitas masing-masing dari 10 kendaraan Artha Rent.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Unduh CSV
          </Button>
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Catat Pemasukan / Pengeluaran
          </Button>
        </div>
      </div>

      {/* Financial KPI Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Pemasukan Kumulatif
            </span>
            <ArrowUpRight className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-2">
            {formatRupiah(totalIncome)}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            Dari sewa kendaraan & overtime
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Total Pengeluaran Operasional
            </span>
            <ArrowDownRight className="h-4 w-4 text-rose-500" />
          </div>
          <p className="text-xl font-bold text-rose-600 dark:text-rose-400 mt-2">
            {formatRupiah(totalExpense)}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            Servis, pajak, cuci, asuransi & BBM
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Arus Kas Bersih (Net Profit)
            </span>
            <Wallet className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-xl font-bold text-blue-600 dark:text-blue-400 mt-2">
            {formatRupiah(netProfit)}
          </p>
          <p className="text-[11px] text-muted-foreground mt-1">
            Margin bersih:{" "}
            {totalIncome > 0 ? Math.round((netProfit / totalIncome) * 100) : 0}%
          </p>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-emerald-600 to-teal-700 text-white border-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-100">
              Unit Paling Menguntungkan
            </span>
            <Award className="h-4 w-4 text-amber-300" />
          </div>
          <p className="text-base font-bold mt-2 truncate">
            {topVehicle
              ? `${topVehicle.unitCode} • ${topVehicle.name}`
              : "Belum ada data"}
          </p>
          <p className="text-[11px] text-emerald-100 mt-1">
            Laba Bersih:{" "}
            <strong>
              {topVehicle ? formatRupiah(topVehicle.netProfit) : "Rp 0"}
            </strong>
          </p>
        </Card>
      </div>

      {/* Two Analytics Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Chart 1: Monthly Income vs Expense */}
        <Card>
          <CardHeader>
            <CardTitle>Perbandingan Pemasukan vs Pengeluaran Bulanan</CardTitle>
            <CardDescription>
              Tren arus kas 6 bulan terakhir (dalam Rupiah)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlySeries}
                  margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="monthLabel" tick={{ fontSize: 11 }} />
                  <YAxis
                    tickFormatter={(v) => `${Math.round(v / 1000000)}jt`}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(val: number) => formatRupiah(Number(val))}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="pemasukan"
                    name="Pemasukan"
                    fill="#2563eb"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="pengeluaran"
                    name="Pengeluaran"
                    fill="#e11d48"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Chart 2: Revenue & Profit per each of the 10 Vehicles */}
        <Card>
          <CardHeader>
            <CardTitle>
              Performa Pendapatan per 10 Kendaraan (Unit 01–10)
            </CardTitle>
            <CardDescription>
              Perbandingan omzet kotor vs laba bersih masing-masing armada
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={vehiclePerformance}
                  margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="unitCode" tick={{ fontSize: 10 }} />
                  <YAxis
                    tickFormatter={(v) => `${Math.round(v / 1000000)}jt`}
                    tick={{ fontSize: 11 }}
                  />
                  <Tooltip
                    formatter={(val: number) => formatRupiah(Number(val))}
                    labelFormatter={(label) => {
                      const found = vehiclePerformance.find(
                        (v) => v.unitCode === label
                      );
                      return found ? `${found.unitCode} - ${found.name}` : label;
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar
                    dataKey="income"
                    name="Pendapatan Sewa"
                    fill="#3b82f6"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="netProfit"
                    name="Laba Bersih Unit"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ranking Table of the 10 Vehicles */}
      <Card>
        <CardHeader>
          <CardTitle>Rincian Profitabilitas per Unit Armada (10 Kendaraan)</CardTitle>
          <CardDescription>
            Diurutkan berdasarkan kontribusi laba bersih tertinggi untuk membantu evaluasi peremajaan unit.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 px-3">Peringkat & Unit</th>
                  <th className="py-2.5 px-3">Kendaraan</th>
                  <th className="py-2.5 px-3 text-right">Total Pendapatan</th>
                  <th className="py-2.5 px-3 text-right">Biaya Servis/Ops</th>
                  <th className="py-2.5 px-3 text-right">Laba Bersih</th>
                  <th className="py-2.5 px-3 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {[...vehiclePerformance]
                  .sort((a, b) => b.netProfit - a.netProfit)
                  .map((v, idx) => {
                    const margin =
                      v.income > 0
                        ? Math.round((v.netProfit / v.income) * 100)
                        : 0;
                    return (
                      <tr key={v.id} className="hover:bg-muted/30">
                        <td className="py-3 px-3 font-bold">
                          #{idx + 1} • {v.unitCode}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-semibold">{v.name}</span>{" "}
                          <span className="text-muted-foreground font-mono">
                            ({v.plateNumber})
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-medium text-emerald-600 dark:text-emerald-400">
                          {formatRupiah(v.income)}
                        </td>
                        <td className="py-3 px-3 text-right font-medium text-rose-600 dark:text-rose-400">
                          {formatRupiah(v.expense)}
                        </td>
                        <td className="py-3 px-3 text-right font-bold">
                          {formatRupiah(v.netProfit)}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <Badge tone={margin >= 75 ? "success" : "info"}>
                            {margin}%
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Cashbook Ledger */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle>Buku Kas Operasional (Pemasukan & Pengeluaran)</CardTitle>
            <CardDescription>
              Riwayat jurnal kas lengkap Artha Rent
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <SelectField
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-44 h-9 text-xs"
            >
              <option value="ALL">Semua Arus Kas</option>
              <option value="INCOME">Hanya Pemasukan</option>
              <option value="EXPENSE">Hanya Pengeluaran</option>
            </SelectField>
            <SelectField
              value={unitFilter}
              onChange={(e) => setUnitFilter(e.target.value)}
              className="w-48 h-9 text-xs"
            >
              <option value="ALL">Semua 10 Kendaraan</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.unitCode} - {v.name}
                </option>
              ))}
            </SelectField>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2.5 px-3">Tanggal</th>
                  <th className="py-2.5 px-3">Jenis & Kategori</th>
                  <th className="py-2.5 px-3">Unit Terkait</th>
                  <th className="py-2.5 px-3">Keterangan</th>
                  <th className="py-2.5 px-3 text-right">Nominal</th>
                  <th className="py-2.5 px-2 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredTx.slice(0, 60).map((t) => (
                  <tr key={t.id} className="hover:bg-muted/30">
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      {formatDateID(t.date)}
                    </td>
                    <td className="py-2.5 px-3">
                      <Badge
                        tone={t.type === "INCOME" ? "success" : "danger"}
                      >
                        {t.type === "INCOME" ? "MASUK" : "KELUAR"} •{" "}
                        {t.category.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="py-2.5 px-3 font-medium">
                      {t.vehicleLabel || "Operasional Umum"}
                    </td>
                    <td className="py-2.5 px-3 text-muted-foreground">
                      {t.description} ({t.paymentMethod})
                    </td>
                    <td
                      className={`py-2.5 px-3 text-right font-bold whitespace-nowrap ${
                        t.type === "INCOME"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {t.type === "INCOME" ? "+" : "-"}{" "}
                      {formatRupiah(t.amount)}
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteTx(t.id)}
                        className="p-1 text-muted-foreground hover:text-rose-600"
                        title="Hapus"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add Manual Transaction Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Catat Pemasukan / Pengeluaran Kas"
        description="Catat biaya cuci mobil, servis, pajak, asuransi, bensin operasional, atau pemasukan lain."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveTx} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel>Jenis Transaksi *</FieldLabel>
              <SelectField
                value={form.type}
                onChange={(e) => {
                  const nextType = e.target.value as "INCOME" | "EXPENSE";
                  setForm({
                    ...form,
                    type: nextType,
                    category:
                      nextType === "EXPENSE" ? "SERVIS_OLI" : "SEWA_KENDARAAN",
                  });
                }}
              >
                <option value="EXPENSE">Pengeluaran Operasional</option>
                <option value="INCOME">Pemasukan Kas</option>
              </SelectField>
            </div>

            <div>
              <FieldLabel>Tanggal *</FieldLabel>
              <Input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>

            <div className="col-span-2">
              <FieldLabel>Kategori Pos Kas *</FieldLabel>
              <SelectField
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {(form.type === "EXPENSE"
                  ? EXPENSE_CATEGORIES
                  : INCOME_CATEGORIES
                ).map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </SelectField>
            </div>

            <div>
              <FieldLabel>Nominal (Rp) *</FieldLabel>
              <Input
                type="number"
                required
                min={1000}
                placeholder="150000"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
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
                <option value="TRANSFER">Transfer Bank</option>
                <option value="QRIS">QRIS</option>
                <option value="TUNAI">Tunai</option>
              </SelectField>
            </div>

            <div className="col-span-2">
              <FieldLabel>Alokasi Kendaraan (Opsional)</FieldLabel>
              <SelectField
                value={form.vehicleId}
                onChange={(e) =>
                  setForm({ ...form, vehicleId: e.target.value })
                }
              >
                <option value="">-- Operasional Umum Kantor --</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.unitCode} - {v.name}
                  </option>
                ))}
              </SelectField>
            </div>

            <div className="col-span-2">
              <FieldLabel>Keterangan Transaksi *</FieldLabel>
              <Input
                required
                placeholder="Contoh: Cuci hidrolik & vakum interior 3 mobil..."
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Menyimpan..." : "Simpan Transaksi"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
