"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Car, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateID, formatDateTimeID, formatRupiah } from "@/lib/utils";

export interface PrintableBookingData {
  id: string;
  bookingCode: string;
  createdAt: string;
  startDate: string;
  endDate: string;
  durationHours: number;
  packageType: string;
  driverName: string | null;
  basePrice: number;
  driverCost: number;
  deliveryFee: number;
  overtimeFee: number;
  lateFine: number;
  discount: number;
  totalPrice: number;
  paidAmount: number;
  paymentStatus: string;
  pickupLocation: string | null;
  guaranteeItem: string | null;
  notes: string | null;
  vehicle: {
    unitCode: string;
    name: string;
    plateNumber: string;
    year: number;
    color: string;
    transmission: string;
    category: string;
    odometer: number;
  };
  customer: {
    name: string;
    phone: string;
    address: string;
    ktpNumber: string;
    simNumber: string | null;
  };
}

export function PrintDocumentClient({
  data,
}: {
  data: PrintableBookingData;
}) {
  const [docMode, setDocMode] = React.useState<"BOTH" | "INVOICE" | "CONTRACT">(
    "BOTH"
  );

  const remaining = Math.max(0, data.totalPrice - data.paidAmount);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 py-6 px-4 print:bg-white print:p-0">
      {/* Top Action Bar (Hidden when printing) */}
      <div className="max-w-4xl mx-auto mb-6 flex flex-wrap items-center justify-between gap-3 bg-card border border-border rounded-2xl p-4 shadow-sm no-print">
        <div className="flex items-center gap-3">
          <Link href="/bookings">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4" />
              Kembali
            </Button>
          </Link>
          <div className="flex rounded-xl border border-border p-0.5 bg-muted/50 text-xs">
            <button
              type="button"
              onClick={() => setDocMode("BOTH")}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                docMode === "BOTH"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              }`}
            >
              Invoice + Perjanjian (2 Hal)
            </button>
            <button
              type="button"
              onClick={() => setDocMode("INVOICE")}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                docMode === "INVOICE"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              }`}
            >
              Hanya Invoice
            </button>
            <button
              type="button"
              onClick={() => setDocMode("CONTRACT")}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                docMode === "CONTRACT"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground"
              }`}
            >
              Hanya Surat Perjanjian
            </button>
          </div>
        </div>

        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" />
          Cetak / Simpan PDF
        </Button>
      </div>

      {/* PAGE 1: INVOICE RESMI ARTHA RENT */}
      {(docMode === "BOTH" || docMode === "INVOICE") && (
        <div className="max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl shadow-md p-8 sm:p-10 mb-8 print:shadow-none print:rounded-none print:mb-0 print:p-2">
          {/* Letterhead */}
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-5">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <Car className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  ARTHA RENT
                </h1>
                <p className="text-xs text-slate-600">
                  Layanan Sewa Mobil & Motor Profesional • Jl. Raya Artha Niaga No. 10, Jakarta
                </p>
                <p className="text-xs text-slate-600">
                  WhatsApp Operasional: 0811-8899-1010 • www.artharent.id
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="inline-block rounded-md bg-blue-600 text-white px-3 py-1 text-xs font-bold uppercase tracking-wider">
                INVOICE SEWA
              </span>
              <p className="font-mono text-sm font-bold mt-2">
                {data.bookingCode}
              </p>
              <p className="text-xs text-slate-500">
                Tanggal Cetak: {formatDateID(new Date())}
              </p>
            </div>
          </div>

          {/* Customer & Vehicle Info */}
          <div className="grid grid-cols-2 gap-6 py-6 text-xs">
            <div className="rounded-xl border border-slate-200 p-4 space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">
                Ditagihkan Kepada (Penyewa)
              </p>
              <p className="text-sm font-bold text-slate-900">
                {data.customer.name}
              </p>
              <p>No. WhatsApp: {data.customer.phone}</p>
              <p>No. KTP: {data.customer.ktpNumber}</p>
              {data.customer.simNumber && <p>No. SIM: {data.customer.simNumber}</p>}
              <p className="text-slate-600">{data.customer.address}</p>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-1.5">
              <p className="font-bold uppercase tracking-wider text-slate-500 text-[10px]">
                Spesifikasi Unit & Jadwal Sewa
              </p>
              <p className="text-sm font-bold text-slate-900">
                {data.vehicle.unitCode} — {data.vehicle.name}
              </p>
              <p>
                Plat Nomor: <strong>{data.vehicle.plateNumber}</strong> •{" "}
                {data.vehicle.color} ({data.vehicle.transmission})
              </p>
              <p>Mulai: {formatDateTimeID(data.startDate)}</p>
              <p>Kembali: {formatDateTimeID(data.endDate)} ({data.durationHours} Jam)</p>
              <p>
                Paket:{" "}
                <strong>
                  {data.packageType === "DENGAN_SOPIR"
                    ? `Dengan Sopir (${data.driverName || "Artha Rent"})`
                    : "Lepas Kunci"}
                </strong>
              </p>
            </div>
          </div>

          {/* Line Items Table */}
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-slate-100 border-y border-slate-300 text-left">
                <th className="py-2.5 px-3 font-bold">Deskripsi Komponen Biaya</th>
                <th className="py-2.5 px-3 font-bold">Keterangan</th>
                <th className="py-2.5 px-3 font-bold text-right">Jumlah (IDR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="py-3 px-3 font-medium">
                  Sewa Pokok Kendaraan ({data.vehicle.name})
                </td>
                <td className="py-3 px-3 text-slate-600">
                  Durasi {data.durationHours} Jam
                </td>
                <td className="py-3 px-3 text-right font-semibold">
                  {formatRupiah(data.basePrice)}
                </td>
              </tr>
              {data.driverCost > 0 && (
                <tr>
                  <td className="py-3 px-3 font-medium">Jasa Layanan Sopir</td>
                  <td className="py-3 px-3 text-slate-600">
                    {data.driverName || "Sopir Resmi Artha Rent"}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold">
                    {formatRupiah(data.driverCost)}
                  </td>
                </tr>
              )}
              {data.deliveryFee > 0 && (
                <tr>
                  <td className="py-3 px-3 font-medium">Biaya Antar-Jemput Unit</td>
                  <td className="py-3 px-3 text-slate-600">
                    {data.pickupLocation || "Sesuai alamat penyewa"}
                  </td>
                  <td className="py-3 px-3 text-right font-semibold">
                    {formatRupiah(data.deliveryFee)}
                  </td>
                </tr>
              )}
              {data.overtimeFee > 0 && (
                <tr>
                  <td className="py-3 px-3 font-medium">Biaya Overtime</td>
                  <td className="py-3 px-3 text-slate-600">Kelebihan jam sewa</td>
                  <td className="py-3 px-3 text-right font-semibold">
                    {formatRupiah(data.overtimeFee)}
                  </td>
                </tr>
              )}
              {data.lateFine > 0 && (
                <tr>
                  <td className="py-3 px-3 font-medium">
                    Denda Keterlambatan / Klaim Kondisi
                  </td>
                  <td className="py-3 px-3 text-slate-600">Sesuai pemeriksaan</td>
                  <td className="py-3 px-3 text-right font-semibold">
                    {formatRupiah(data.lateFine)}
                  </td>
                </tr>
              )}
              {data.discount > 0 && (
                <tr>
                  <td className="py-3 px-3 font-medium text-emerald-700">
                    Potongan Diskon Khusus
                  </td>
                  <td className="py-3 px-3 text-slate-600">Promo / Pelanggan</td>
                  <td className="py-3 px-3 text-right font-semibold text-emerald-700">
                    - {formatRupiah(data.discount)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {/* Totals */}
          <div className="mt-6 flex flex-col sm:flex-row justify-between gap-6 border-t-2 border-slate-900 pt-4 text-xs">
            <div className="space-y-1 max-w-sm">
              <p className="font-bold">Informasi Pembayaran Resmi:</p>
              <p>Bank BCA: 8720-1199-10 a.n. PT Artha Rent Indonesia</p>
              <p>Jaminan Diterima: {data.guaranteeItem || "KTP Asli"}</p>
              {data.notes && <p>Catatan: {data.notes}</p>}
            </div>

            <div className="w-full sm:w-72 space-y-2">
              <div className="flex justify-between text-sm font-bold">
                <span>TOTAL TAGIHAN</span>
                <span>{formatRupiah(data.totalPrice)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Telah Dibayar</span>
                <span>{formatRupiah(data.paidAmount)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-300 text-sm font-extrabold">
                <span>SISA PELUNASAN</span>
                <span>{formatRupiah(remaining)}</span>
              </div>
              <div className="text-right pt-1">
                <span className="inline-block px-2.5 py-0.5 rounded border border-slate-800 font-bold text-[11px]">
                  STATUS:{" "}
                  {data.paymentStatus === "PAID"
                    ? "LUNAS"
                    : data.paymentStatus === "DP"
                    ? "UANG MUKA (DP)"
                    : "BELUM DIBAYAR"}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAGE 2: SURAT PERJANJIAN SEWA KENDARAAN (SPK) */}
      {(docMode === "BOTH" || docMode === "CONTRACT") && (
        <div
          className={`max-w-4xl mx-auto bg-white text-slate-900 rounded-2xl shadow-md p-8 sm:p-10 print:shadow-none print:rounded-none print:p-2 ${
            docMode === "BOTH" ? "print-page-break" : ""
          }`}
        >
          <div className="text-center border-b-2 border-slate-900 pb-4">
            <h2 className="text-lg font-extrabold uppercase tracking-wide">
              SURAT PERJANJIAN SEWA KENDARAAN
            </h2>
            <p className="text-xs font-semibold text-slate-600">
              ARTHA RENT • Nomor Dokumen: SPK/{data.bookingCode}
            </p>
          </div>

          <div className="mt-5 space-y-4 text-xs leading-relaxed text-slate-800">
            <p>
              Pada hari ini, tanggal <strong>{formatDateID(data.createdAt)}</strong>, yang bertanda tangan di bawah ini:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div>
                <p className="font-bold">PIHAK PERTAMA (Pemilik / Pengelola):</p>
                <p>Perusahaan: <strong>Artha Rent</strong></p>
                <p>Alamat: Jl. Raya Artha Niaga No. 10, Jakarta</p>
                <p>Selanjutnya disebut sebagai <strong>PIHAK PERTAMA</strong>.</p>
              </div>
              <div>
                <p className="font-bold">PIHAK KEDUA (Penyewa):</p>
                <p>Nama Lengkap: <strong>{data.customer.name}</strong></p>
                <p>NIK KTP / SIM: {data.customer.ktpNumber} / {data.customer.simNumber || "-"}</p>
                <p>No. WhatsApp: {data.customer.phone}</p>
                <p>Alamat: {data.customer.address}</p>
              </div>
            </div>

            <p>
              Kedua belah pihak sepakat mengikatkan diri dalam perjanjian sewa kendaraan untuk unit{" "}
              <strong>
                {data.vehicle.name} ({data.vehicle.plateNumber}) — Warna {data.vehicle.color}, Tahun {data.vehicle.year}
              </strong>{" "}
              dengan ketentuan pasal-pasal sebagai berikut:
            </p>

            <ol className="list-decimal pl-5 space-y-2">
              <li>
                <strong>Masa Sewa & Pengembalian:</strong> Kendaraan disewa mulai{" "}
                <strong>{formatDateTimeID(data.startDate)}</strong> hingga{" "}
                <strong>{formatDateTimeID(data.endDate)}</strong> ({data.durationHours} jam) dengan paket{" "}
                <strong>
                  {data.packageType === "DENGAN_SOPIR" ? "Dengan Sopir" : "Lepas Kunci"}
                </strong>
                . Keterlambatan pengembalian tanpa konfirmasi dikenakan tarif overtime sebesar 10% per jam dari tarif harian.
              </li>
              <li>
                <strong>Larangan Pengalihan & Hukum:</strong> PIHAK KEDUA dilarang keras menggadaikan, menyewakan kembali (pindah tangan), mengubah bentuk/komponen, atau menggunakan kendaraan untuk tindak pidana melanggar hukum Republik Indonesia.
              </li>
              <li>
                <strong>Tanggung Jawab Kerusakan & Kehilangan:</strong> Segala bentuk lecet, tabrakan, kerusakan akibat kelalaian, tilang elektronik (ETLE), maupun kehilangan perlengkapan selama masa sewa menjadi tanggung jawab penuh PIHAK KEDUA termasuk biaya klaim asuransi/bengkel.
              </li>
              <li>
                <strong>Bahan Bakar & Kebersihan:</strong> Posisi indikator BBM saat kendaraan dikembalikan wajib sesuai posisi saat serah terima awal. Jaminan berupa{" "}
                <strong>{data.guaranteeItem || "KTP Asli"}</strong> dikembalikan setelah pemeriksaan fisik unit dinyatakan lengkap.
              </li>
            </ol>

            <div className="rounded-xl border border-slate-300 p-3.5 mt-4">
              <p className="font-bold mb-1">Checklist Serah Terima Fisik Unit:</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                <span>[ ✓ ] STNK Fotokopi / Pajak Aktif</span>
                <span>[ ✓ ] AC & Kelistrikan Normal</span>
                <span>[ ✓ ] Ban Cadangan / Dongkrak / Helm</span>
                <span>[ ✓ ] Bodi & Interior Terperiksa</span>
              </div>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-2 gap-8 pt-8 text-center">
              <div className="space-y-16">
                <p className="font-bold">PIHAK PERTAMA (Petugas Artha Rent)</p>
                <div className="border-t border-slate-400 pt-1.5 mx-6">
                  <p className="font-semibold">Admin Operasional Artha Rent</p>
                </div>
              </div>
              <div className="space-y-16">
                <p className="font-bold">PIHAK KEDUA (Penyewa)</p>
                <div className="border-t border-slate-400 pt-1.5 mx-6">
                  <p className="font-semibold">{data.customer.name}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
