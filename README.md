# Artha Rent — Sistem Manajemen Rental 10 Kendaraan

Aplikasi web full-stack modern untuk operasional harian bisnis sewa kendaraan **Artha Rent** (skala tepat maksimal **10 unit kendaraan aktif**).

## Tech Stack
- **Next.js 15 (App Router)** + **TypeScript**
- **Tailwind CSS** + Komponen UI Modular (Radix Dialog & Dark/Light Mode via `next-themes`)
- **Prisma ORM** + **SQLite** (mudah diganti ke PostgreSQL dengan mengubah `provider = "postgresql"` dan `DATABASE_URL` pada `.env`)
- **Recharts** untuk visualisasi grafik keuangan & performa 10 unit kendaraan

## Fitur Utama
1. **Dashboard Ringkasan (`/`)**:
   - 5 KPI Cards (Total Armada `10/10`, Tersedia, Sedang Disewa, Maintenance, Pendapatan & Kas Bersih Bulan Ini).
   - **Kalender / Timeline Horizontal 10 Kendaraan (`UNIT-01` s.d. `UNIT-10`)** interaktif untuk mencegah *double-booking*.
   - Notifikasi pengembalian jatuh tempo hari ini (dengan pintasan pengingat WhatsApp) serta pengingat Servis, Ganti Oli, Pajak & STNK.
2. **Manajemen Armada (`/vehicles`)**:
   - CRUD spesifikasi kendaraan, harga sewa 12 jam & 24 jam, serta kunci batas kapasitas maksimal **10 unit aktif**.
   - Pencatatan riwayat servis, ganti oli, perpanjangan pajak/STNK yang terintegrasi otomatis ke buku pengeluaran kas.
3. **Sistem Booking & Transaksi Sewa (`/bookings`)**:
   - Validasi anti-bentrok jadwal otomatis (real-time & server-side transaction) dan pemblokiran penyewa *blacklist*.
   - Paket **Lepas Kunci** atau **Dengan Sopir**, kalkulasi durasi + antar-jemput + diskon + penyelesaian pengembalian (*overtime* & denda).
   - Cetak / Simpan PDF **Invoice Resmi & Surat Perjanjian Sewa Kendaraan (SPK)** (`/bookings/[id]/print`).
4. **Database Pelanggan / CRM (`/customers`)**:
   - Data KTP/SIM, status verifikasi, manajemen *blacklist* penyewa bermasalah, dan tombol cepat WhatsApp (`wa.me`).
5. **Laporan Keuangan & Arus Kas (`/finance`)**:
   - Pencatatan pemasukan & pengeluaran operasional, ekspor CSV, grafik tren kas 6 bulan, serta peringkat laba bersih per 10 unit kendaraan.

## Cara Menjalankan
```bash
npm install
npm run db:setup
npm run dev
```
Buka `http://localhost:3000` di browser.
