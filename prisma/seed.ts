import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function addDays(base: Date, days: number, hours = 9, minutes = 0): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

function addMonths(base: Date, months: number, day = 15): Date {
  const d = new Date(base);
  d.setMonth(d.getMonth() + months);
  d.setDate(day);
  d.setHours(10, 0, 0, 0);
  return d;
}

async function main() {
  console.log("Seeding database Artha Rent (10 Kendaraan)...");

  await prisma.transaction.deleteMany();
  await prisma.serviceRecord.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.vehicle.deleteMany();

  const now = new Date();

  // 1. Seed 10 Vehicles (8 Mobil + 2 Motor)
  const vehiclesData = [
    {
      unitNumber: 1,
      unitCode: "UNIT-01",
      name: "Toyota Avanza 1.5 G CVT",
      brand: "Toyota",
      category: "MOBIL",
      plateNumber: "B 1081 ART",
      year: 2024,
      color: "Putih Mutiara",
      transmission: "Automatic",
      seats: 7,
      rate12h: 275000,
      rate24h: 400000,
      driverFeePerDay: 200000,
      status: "RENTED",
      odometer: 28450,
      stnkExpiry: addDays(now, 420),
      taxExpiry: addDays(now, 14), // Mendekati jatuh tempo pajak!
      nextServiceDate: addDays(now, 35),
      nextOilChangeKm: 32000,
      notes: "Unit favorit keluarga, kondisi prima, E-Toll tersedia.",
    },
    {
      unitNumber: 2,
      unitCode: "UNIT-02",
      name: "Mitsubishi Xpander Ultimate",
      brand: "Mitsubishi",
      category: "MOBIL",
      plateNumber: "B 1202 ART",
      year: 2024,
      color: "Hitam Metalik",
      transmission: "Automatic",
      seats: 7,
      rate12h: 325000,
      rate24h: 475000,
      driverFeePerDay: 200000,
      status: "RENTED",
      odometer: 24120,
      stnkExpiry: addDays(now, 510),
      taxExpiry: addDays(now, 180),
      nextServiceDate: addDays(now, 5), // Mendekati jadwal servis!
      nextOilChangeKm: 25000,
      notes: "Captain seat nyaman, kaca film V-Kool.",
    },
    {
      unitNumber: 3,
      unitCode: "UNIT-03",
      name: "Toyota Innova Zenix 2.0 G HV",
      brand: "Toyota",
      category: "MOBIL",
      plateNumber: "B 1503 ART",
      year: 2025,
      color: "Hitam Attitude",
      transmission: "Automatic",
      seats: 7,
      rate12h: 550000,
      rate24h: 800000,
      driverFeePerDay: 250000,
      status: "RENTED",
      odometer: 16800,
      stnkExpiry: addDays(now, 750),
      taxExpiry: addDays(now, 210),
      nextServiceDate: addDays(now, 45),
      nextOilChangeKm: 20000,
      notes: "Unit VIP Hybrid irit BBM, sering dipakai tamu korporat.",
    },
    {
      unitNumber: 4,
      unitCode: "UNIT-04",
      name: "Honda Brio RS CVT",
      brand: "Honda",
      category: "MOBIL",
      plateNumber: "B 1404 ART",
      year: 2023,
      color: "Kuning Phoenix",
      transmission: "Automatic",
      seats: 5,
      rate12h: 225000,
      rate24h: 325000,
      driverFeePerDay: 175000,
      status: "AVAILABLE",
      odometer: 34900,
      stnkExpiry: addDays(now, 290),
      taxExpiry: addDays(now, 95),
      nextServiceDate: addDays(now, 25),
      nextOilChangeKm: 38000,
      notes: "City car lincah dan hemat BBM untuk dalam kota.",
    },
    {
      unitNumber: 5,
      unitCode: "UNIT-05",
      name: "Daihatsu Terios R AT Custom",
      brand: "Daihatsu",
      category: "MOBIL",
      plateNumber: "B 1705 ART",
      year: 2023,
      color: "Silver Metalik",
      transmission: "Automatic",
      seats: 7,
      rate12h: 300000,
      rate24h: 425000,
      driverFeePerDay: 200000,
      status: "MAINTENANCE",
      odometer: 41200,
      stnkExpiry: addDays(now, 310),
      taxExpiry: addDays(now, 120),
      nextServiceDate: addDays(now, 0), // Sedang servis hari ini
      nextOilChangeKm: 46000,
      notes: "Sedang peremajaan kaki-kaki & flushing AC di bengkel resmi.",
    },
    {
      unitNumber: 6,
      unitCode: "UNIT-06",
      name: "Honda HR-V 1.5 SE CVT",
      brand: "Honda",
      category: "MOBIL",
      plateNumber: "B 1806 ART",
      year: 2024,
      color: "Abu-abu Meteoroid",
      transmission: "Automatic",
      seats: 5,
      rate12h: 450000,
      rate24h: 650000,
      driverFeePerDay: 225000,
      status: "AVAILABLE",
      odometer: 19300,
      stnkExpiry: addDays(now, 640),
      taxExpiry: addDays(now, 275),
      nextServiceDate: addDays(now, 60),
      nextOilChangeKm: 24000,
      notes: "Panoramic glass roof, cocok untuk wedding / eksekutif muda.",
    },
    {
      unitNumber: 7,
      unitCode: "UNIT-07",
      name: "Toyota HiAce Commuter 15-Seat",
      brand: "Toyota",
      category: "MOBIL",
      plateNumber: "B 7007 ART",
      year: 2023,
      color: "Putih Solid",
      transmission: "Manual",
      seats: 15,
      rate12h: 850000,
      rate24h: 1250000,
      driverFeePerDay: 300000,
      status: "AVAILABLE",
      odometer: 52600,
      stnkExpiry: addDays(now, 22), // STNK mendekati jatuh tempo!
      taxExpiry: addDays(now, 22),
      nextServiceDate: addDays(now, 18),
      nextOilChangeKm: 55000,
      notes: "Khusus paket Dengan Sopir untuk rombongan wisata / ziarah / kantor.",
    },
    {
      unitNumber: 8,
      unitCode: "UNIT-08",
      name: "Suzuki Ertiga Hybrid GX MT",
      brand: "Suzuki",
      category: "MOBIL",
      plateNumber: "B 1908 ART",
      year: 2024,
      color: "Merah Burgundy",
      transmission: "Manual",
      seats: 7,
      rate12h: 250000,
      rate24h: 375000,
      driverFeePerDay: 200000,
      status: "AVAILABLE",
      odometer: 22750,
      stnkExpiry: addDays(now, 480),
      taxExpiry: addDays(now, 140),
      nextServiceDate: addDays(now, 50),
      nextOilChangeKm: 27000,
      notes: "Transmisi manual responsif, AC double blower dingin.",
    },
    {
      unitNumber: 9,
      unitCode: "UNIT-09",
      name: "Yamaha NMAX Turbo 155",
      brand: "Yamaha",
      category: "MOTOR",
      plateNumber: "B 4909 ART",
      year: 2025,
      color: "Magma Black",
      transmission: "Automatic",
      seats: 2,
      rate12h: 95000,
      rate24h: 140000,
      driverFeePerDay: 100000,
      status: "RENTED",
      odometer: 8900,
      stnkExpiry: addDays(now, 810),
      taxExpiry: addDays(now, 190),
      nextServiceDate: addDays(now, 9), // Servis mendekati jatuh tempo
      nextOilChangeKm: 10000,
      notes: "Termasuk 2 helm SNI bersih & jas hujan.",
    },
    {
      unitNumber: 10,
      unitCode: "UNIT-10",
      name: "Honda PCX 160 ABS",
      brand: "Honda",
      category: "MOTOR",
      plateNumber: "B 4010 ART",
      year: 2024,
      color: "Putih Majestic",
      transmission: "Automatic",
      seats: 2,
      rate12h: 90000,
      rate24h: 135000,
      driverFeePerDay: 100000,
      status: "AVAILABLE",
      odometer: 12300,
      stnkExpiry: addDays(now, 590),
      taxExpiry: addDays(now, 230),
      nextServiceDate: addDays(now, 40),
      nextOilChangeKm: 15000,
      notes: "Termasuk 2 helm SNI, phone holder waterproof & kunci ganda.",
    },
  ];

  const vehicles = [];
  for (const v of vehiclesData) {
    const created = await prisma.vehicle.create({ data: v });
    vehicles.push(created);
  }

  // 2. Seed Customers (CRM)
  const customersData = [
    {
      name: "Budi Santoso",
      phone: "081288997711",
      address: "Jl. Tebet Barat Dalam Raya No. 42, Jakarta Selatan",
      ktpNumber: "3174011505880001",
      simNumber: "880512340991",
      verificationStatus: "VERIFIED",
      isBlacklisted: false,
      notes: "Pelanggan setia korporat, selalu tepat waktu dan mobil kembali bersih.",
    },
    {
      name: "Siti Rahmawati",
      phone: "081399224488",
      address: "Perum Bintaro Jaya Sektor 7 Blok F2 No. 11, Tangerang Selatan",
      ktpNumber: "3674034408920003",
      simNumber: "920811239981",
      verificationStatus: "VERIFIED",
      isBlacklisted: false,
      notes: "Biasa sewa akhir pekan untuk acara keluarga.",
    },
    {
      name: "Andi Pratama Putra",
      phone: "085711223344",
      address: "Jl. Margonda Raya Gg. Kober No. 18, Depok",
      ktpNumber: "3276021911950002",
      simNumber: "951100998812",
      verificationStatus: "VERIFIED",
      isBlacklisted: false,
      notes: "Sering sewa motor NMAX/PCX untuk mobilitas proyek.",
    },
    {
      name: "PT Nusantara Karya Mandiri (Dimas)",
      phone: "08119008877",
      address: "Gedung Menara Kuningan Lt. 9, Jl. HR Rasuna Said, Jakarta Selatan",
      ktpNumber: "3174040802860005",
      simNumber: "860299881122",
      verificationStatus: "VERIFIED",
      isBlacklisted: false,
      notes: "Kontrak sewa tamu direksi, biasa menggunakan Innova Zenix + Sopir.",
    },
    {
      name: "Rizky Ramadhan",
      phone: "082155667788",
      address: "Jl. Kalimalang Raya No. 89, Bekasi Barat",
      ktpNumber: "3275012203970007",
      simNumber: "970388112233",
      verificationStatus: "PENDING",
      isBlacklisted: false,
      notes: "Pelanggan baru, foto SIM sedang diverifikasi ulang.",
    },
    {
      name: "Hendra Wijaya",
      phone: "087833445566",
      address: "Cluster Emerald Summarecon Blok C8, Serpong",
      ktpNumber: "3603121010850004",
      simNumber: "851077665544",
      verificationStatus: "VERIFIED",
      isBlacklisted: false,
      notes: "Sering memesan HiAce untuk rombongan kantor.",
    },
    {
      name: "Doni Saputra",
      phone: "089644332211",
      address: "Jl. Cempaka Putih Tengah No. 15, Jakarta Pusat",
      ktpNumber: "3171051407930009",
      simNumber: "930711998877",
      verificationStatus: "UNVERIFIED",
      isBlacklisted: true,
      blacklistReason:
        "Terlambat pengembalian 3 hari tanpa konfirmasi & ditemukan baret dalam di bumper belakang tanpa mau ganti rugi penuh.",
      notes: "JANGAN DISEWAKAN LAGI (Blacklist Permanen Artha Rent).",
    },
  ];

  const customers = [];
  for (const c of customersData) {
    const created = await prisma.customer.create({ data: c });
    customers.push(created);
  }

  // 3. Seed Service Records
  const serviceRecordsData = [
    {
      vehicleId: vehicles[4].id, // Unit 05 Terios (Maintenance)
      serviceDate: addDays(now, -1),
      serviceType: "PERBAIKAN",
      description: "Peremajaan tie-rod, spooring balancing & flushing evaporator AC",
      workshop: "Astra Daihatsu Pondok Indah",
      odometer: 41200,
      cost: 1650000,
      nextDueDate: addDays(now, 180),
    },
    {
      vehicleId: vehicles[0].id, // Unit 01 Avanza
      serviceDate: addDays(now, -25),
      serviceType: "GANTI_OLI",
      description: "Ganti oli mesin TMO Full Synthetic 0W-20 & filter oli",
      workshop: "Auto2000 Tebet",
      odometer: 26500,
      cost: 780000,
      nextDueDate: addDays(now, 35),
    },
    {
      vehicleId: vehicles[2].id, // Unit 03 Zenix
      serviceDate: addDays(now, -18),
      serviceType: "SERVIS_RUTIN",
      description: "Servis berkala 15.000 KM + cek sistem baterai hybrid",
      workshop: "Auto2000 Kuningan",
      odometer: 15100,
      cost: 1150000,
      nextDueDate: addDays(now, 45),
    },
    {
      vehicleId: vehicles[6].id, // Unit 07 HiAce
      serviceDate: addDays(now, -32),
      serviceType: "BAN_REM",
      description: "Ganti kampas rem depan & rotasi 4 ban",
      workshop: "Nawilis Radio Dalam",
      odometer: 50400,
      cost: 1450000,
      nextDueDate: addDays(now, 120),
    },
    {
      vehicleId: vehicles[8].id, // Unit 09 NMAX
      serviceDate: addDays(now, -20),
      serviceType: "GANTI_OLI",
      description: "Ganti oli Yamalube Turbo Matic & oli gardan",
      workshop: "Yamaha Flagship Shop Cempaka Putih",
      odometer: 7500,
      cost: 145000,
      nextDueDate: addDays(now, 9),
    },
  ];

  for (const s of serviceRecordsData) {
    await prisma.serviceRecord.create({ data: s });
  }

  // 4. Seed Active, Today-Returning, Upcoming, and Completed Bookings
  const bookingsSeed = [
    // ACTIVE #1: Returning TODAY at 18:00 (Unit 01 Avanza - Budi Santoso)
    {
      bookingCode: "INV-AR-202612-001",
      vehicleId: vehicles[0].id,
      customerId: customers[0].id,
      startDate: addDays(now, -2, 18, 0),
      endDate: addDays(now, 0, 18, 0), // Jatuh tempo kembali HARI INI!
      packageType: "LEPAS_KUNCI",
      durationHours: 48,
      basePrice: 800000,
      driverCost: 0,
      deliveryFee: 50000,
      overtimeFee: 0,
      lateFine: 0,
      discount: 0,
      totalPrice: 850000,
      paidAmount: 850000,
      paymentStatus: "PAID",
      status: "ACTIVE",
      pickupLocation: "Antar ke Tebet Barat Dalam",
      guaranteeItem: "KTP Asli + Deposit Rp 500.000",
      notes: "Pengembalian sore ini jam 18:00 WIB.",
    },
    // ACTIVE #2: Returning TODAY at 20:00 (Unit 09 NMAX - Andi Pratama)
    {
      bookingCode: "INV-AR-202612-002",
      vehicleId: vehicles[8].id,
      customerId: customers[2].id,
      startDate: addDays(now, -3, 20, 0),
      endDate: addDays(now, 0, 20, 0), // Jatuh tempo kembali HARI INI!
      packageType: "LEPAS_KUNCI",
      durationHours: 72,
      basePrice: 420000,
      driverCost: 0,
      deliveryFee: 0,
      overtimeFee: 0,
      lateFine: 0,
      discount: 20000,
      totalPrice: 400000,
      paidAmount: 400000,
      paymentStatus: "PAID",
      status: "ACTIVE",
      pickupLocation: "Ambil di Garasi Artha Rent",
      guaranteeItem: "KTP Asli + NPWP",
      notes: "2 Helm SNI dipinjamkan.",
    },
    // ACTIVE #3: Returning in +2 days (Unit 02 Xpander - Siti Rahmawati)
    {
      bookingCode: "INV-AR-202612-003",
      vehicleId: vehicles[1].id,
      customerId: customers[1].id,
      startDate: addDays(now, -1, 9, 0),
      endDate: addDays(now, 2, 9, 0),
      packageType: "LEPAS_KUNCI",
      durationHours: 72,
      basePrice: 1425000,
      driverCost: 0,
      deliveryFee: 75000,
      overtimeFee: 0,
      lateFine: 0,
      discount: 0,
      totalPrice: 1500000,
      paidAmount: 1500000,
      paymentStatus: "PAID",
      status: "ACTIVE",
      pickupLocation: "Bintaro Jaya Sektor 7",
      guaranteeItem: "KTP Asli + Motor Honda Beat",
      notes: "Perjalanan keluarga ke Bandung.",
    },
    // ACTIVE #4: Returning in +3 days (Unit 03 Innova Zenix - PT Nusantara Karya Mandiri)
    {
      bookingCode: "INV-AR-202612-004",
      vehicleId: vehicles[2].id,
      customerId: customers[3].id,
      startDate: addDays(now, -1, 8, 0),
      endDate: addDays(now, 3, 20, 0),
      packageType: "DENGAN_SOPIR",
      driverName: "Pak Slamet Riyadi",
      durationHours: 108,
      basePrice: 3750000,
      driverCost: 1250000,
      deliveryFee: 0,
      overtimeFee: 0,
      lateFine: 0,
      discount: 200000,
      totalPrice: 4800000,
      paidAmount: 2500000,
      paymentStatus: "DP",
      status: "ACTIVE",
      pickupLocation: "Menara Kuningan Jakarta Selatan",
      guaranteeItem: "PO Perusahaan PT Nusantara Karya Mandiri",
      notes: "Pelunasan saat invoice selesai kunjungan tamu Jepang.",
    },
    // UPCOMING BOOKED #5: Unit 04 Brio (+1 to +3 days)
    {
      bookingCode: "INV-AR-202612-005",
      vehicleId: vehicles[3].id,
      customerId: customers[4].id,
      startDate: addDays(now, 1, 10, 0),
      endDate: addDays(now, 3, 10, 0),
      packageType: "LEPAS_KUNCI",
      durationHours: 48,
      basePrice: 650000,
      driverCost: 0,
      deliveryFee: 50000,
      overtimeFee: 0,
      lateFine: 0,
      discount: 0,
      totalPrice: 700000,
      paidAmount: 300000,
      paymentStatus: "DP",
      status: "BOOKED",
      pickupLocation: "Stasiun Bekasi",
      guaranteeItem: "KTP Asli + Deposit Rp 500.000",
      notes: "Booking terjadwal besok pagi.",
    },
    // UPCOMING BOOKED #6: Unit 07 HiAce (+2 to +5 days)
    {
      bookingCode: "INV-AR-202612-006",
      vehicleId: vehicles[6].id,
      customerId: customers[5].id,
      startDate: addDays(now, 2, 6, 0),
      endDate: addDays(now, 5, 22, 0),
      packageType: "DENGAN_SOPIR",
      driverName: "Pak Wahyu Hidayat",
      durationHours: 88,
      basePrice: 5000000,
      driverCost: 1200000,
      deliveryFee: 100000,
      overtimeFee: 0,
      lateFine: 0,
      discount: 100000,
      totalPrice: 6200000,
      paidAmount: 3000000,
      paymentStatus: "DP",
      status: "BOOKED",
      pickupLocation: "Summarecon Serpong",
      guaranteeItem: "KTP Asli + DP 50%",
      notes: "Rombongan outing kantor ke Yogyakarta.",
    },
    // UPCOMING BOOKED #7: Unit 06 HR-V (+3 to +6 days)
    {
      bookingCode: "INV-AR-202612-007",
      vehicleId: vehicles[5].id,
      customerId: customers[0].id,
      startDate: addDays(now, 3, 9, 0),
      endDate: addDays(now, 6, 9, 0),
      packageType: "LEPAS_KUNCI",
      durationHours: 72,
      basePrice: 1950000,
      driverCost: 0,
      deliveryFee: 0,
      overtimeFee: 0,
      lateFine: 0,
      discount: 0,
      totalPrice: 1950000,
      paidAmount: 1950000,
      paymentStatus: "PAID",
      status: "BOOKED",
      pickupLocation: "Garasi Artha Rent",
      guaranteeItem: "Pelanggan VIP Terverifikasi",
      notes: "Sewa lanjutan minggu depan.",
    },
    // UPCOMING BOOKED #8: Unit 08 Ertiga (+1 to +4 days)
    {
      bookingCode: "INV-AR-202612-008",
      vehicleId: vehicles[7].id,
      customerId: customers[1].id,
      startDate: addDays(now, 1, 14, 0),
      endDate: addDays(now, 4, 14, 0),
      packageType: "LEPAS_KUNCI",
      durationHours: 72,
      basePrice: 1125000,
      driverCost: 0,
      deliveryFee: 0,
      overtimeFee: 0,
      lateFine: 0,
      discount: 0,
      totalPrice: 1125000,
      paidAmount: 500000,
      paymentStatus: "DP",
      status: "BOOKED",
      pickupLocation: "Garasi Artha Rent",
      guaranteeItem: "KTP Asli + Deposit Rp 500.000",
    },
    // UPCOMING BOOKED #9: Unit 10 PCX (+2 to +6 days)
    {
      bookingCode: "INV-AR-202612-009",
      vehicleId: vehicles[9].id,
      customerId: customers[2].id,
      startDate: addDays(now, 2, 9, 0),
      endDate: addDays(now, 6, 9, 0),
      packageType: "LEPAS_KUNCI",
      durationHours: 96,
      basePrice: 540000,
      driverCost: 0,
      deliveryFee: 25000,
      overtimeFee: 0,
      lateFine: 0,
      discount: 0,
      totalPrice: 565000,
      paidAmount: 565000,
      paymentStatus: "PAID",
      status: "BOOKED",
      pickupLocation: "Stasiun Manggarai",
      guaranteeItem: "KTP Asli",
    },
    // COMPLETED #10 (Earlier this month): Unit 06 HR-V
    {
      bookingCode: "INV-AR-202611-098",
      vehicleId: vehicles[5].id,
      customerId: customers[5].id,
      startDate: addDays(now, -6, 8, 0),
      endDate: addDays(now, -3, 8, 0),
      actualReturnDate: addDays(now, -3, 10, 0),
      packageType: "LEPAS_KUNCI",
      durationHours: 72,
      basePrice: 1950000,
      driverCost: 0,
      deliveryFee: 50000,
      overtimeFee: 130000,
      lateFine: 0,
      discount: 0,
      totalPrice: 2130000,
      paidAmount: 2130000,
      paymentStatus: "PAID",
      status: "COMPLETED",
      pickupLocation: "Garasi Artha Rent",
      guaranteeItem: "KTP Asli + Deposit",
      notes: "Overtime 2 jam sudah dilunasi.",
    },
  ];

  const createdBookings = [];
  for (const b of bookingsSeed) {
    const created = await prisma.booking.create({ data: b });
    createdBookings.push(created);
  }

  // 5. Seed Financial Transactions (Current Month + Last 5 Months for rich charts & per-unit profitability)
  const transactionsData = [
    // Current Month Incomes from Bookings
    {
      date: addDays(now, -2),
      type: "INCOME",
      category: "SEWA_KENDARAAN",
      amount: 850000,
      description: "Pelunasan Sewa Toyota Avanza (INV-AR-202612-001)",
      paymentMethod: "TRANSFER",
      vehicleId: vehicles[0].id,
      bookingId: createdBookings[0].id,
    },
    {
      date: addDays(now, -3),
      type: "INCOME",
      category: "SEWA_KENDARAAN",
      amount: 400000,
      description: "Pelunasan Sewa Yamaha NMAX Turbo (INV-AR-202612-002)",
      paymentMethod: "QRIS",
      vehicleId: vehicles[8].id,
      bookingId: createdBookings[1].id,
    },
    {
      date: addDays(now, -1),
      type: "INCOME",
      category: "SEWA_KENDARAAN",
      amount: 1500000,
      description: "Pelunasan Sewa Mitsubishi Xpander (INV-AR-202612-003)",
      paymentMethod: "TRANSFER",
      vehicleId: vehicles[1].id,
      bookingId: createdBookings[2].id,
    },
    {
      date: addDays(now, -1),
      type: "INCOME",
      category: "SEWA_KENDARAAN",
      amount: 2500000,
      description: "DP Sewa Toyota Innova Zenix + Sopir (INV-AR-202612-004)",
      paymentMethod: "TRANSFER",
      vehicleId: vehicles[2].id,
      bookingId: createdBookings[3].id,
    },
    {
      date: addDays(now, 0),
      type: "INCOME",
      category: "SEWA_KENDARAAN",
      amount: 3000000,
      description: "DP 50% Sewa Toyota HiAce Rombongan (INV-AR-202612-006)",
      paymentMethod: "TRANSFER",
      vehicleId: vehicles[6].id,
      bookingId: createdBookings[5].id,
    },
    {
      date: addDays(now, 0),
      type: "INCOME",
      category: "SEWA_KENDARAAN",
      amount: 1950000,
      description: "Pelunasan Booking Honda HR-V SE (INV-AR-202612-007)",
      paymentMethod: "TRANSFER",
      vehicleId: vehicles[5].id,
      bookingId: createdBookings[6].id,
    },
    {
      date: addDays(now, 0),
      type: "INCOME",
      category: "SEWA_KENDARAAN",
      amount: 1365000,
      description: "DP Booking Brio, Ertiga & Pelunasan PCX",
      paymentMethod: "QRIS",
      vehicleId: vehicles[3].id,
      bookingId: createdBookings[4].id,
    },
    // Current Month Operational Expenses
    {
      date: addDays(now, -1),
      type: "EXPENSE",
      category: "SERVIS_OLI",
      amount: 1650000,
      description: "Perbaikan Kaki-Kaki & Flushing AC Daihatsu Terios (UNIT-05)",
      paymentMethod: "TRANSFER",
      vehicleId: vehicles[4].id,
    },
    {
      date: addDays(now, -1),
      type: "EXPENSE",
      category: "CUCI_MOBIL",
      amount: 350000,
      description: "Cuci Salon & Fogging Interior 5 Armada Mobil",
      paymentMethod: "TUNAI",
      vehicleId: vehicles[2].id,
    },
    {
      date: addDays(now, 0),
      type: "EXPENSE",
      category: "BENSIN_OPERASIONAL",
      amount: 450000,
      description: "BBM Operasional Antar-Jemput Unit ke Pelanggan",
      paymentMethod: "QRIS",
      vehicleId: vehicles[0].id,
    },
  ];

  // Historical Monthly Data (Last 5 Months across all 10 vehicles so every unit has realistic performance!)
  const monthlyMultipliers = [
    { offset: -5, factor: 0.78 },
    { offset: -4, factor: 0.85 },
    { offset: -3, factor: 0.92 },
    { offset: -2, factor: 0.88 },
    { offset: -1, factor: 1.05 },
  ];

  const baseMonthlyIncomeByUnit = [
    5600000, // Unit 01 Avanza
    6800000, // Unit 02 Xpander
    11200000, // Unit 03 Innova Zenix (Most profitable!)
    4800000, // Unit 04 Brio
    4900000, // Unit 05 Terios
    8200000, // Unit 06 HR-V
    12500000, // Unit 07 HiAce (High gross, higher expense)
    4600000, // Unit 08 Ertiga
    2100000, // Unit 09 NMAX
    1950000, // Unit 10 PCX
  ];

  const baseMonthlyExpenseByUnit = [
    850000, // Unit 01
    950000, // Unit 02
    1450000, // Unit 03
    650000, // Unit 04
    1300000, // Unit 05
    1100000, // Unit 06
    2900000, // Unit 07
    750000, // Unit 08
    280000, // Unit 09
    250000, // Unit 10
  ];

  for (const m of monthlyMultipliers) {
    for (let i = 0; i < vehicles.length; i++) {
      const incAmount = Math.round((baseMonthlyIncomeByUnit[i] * m.factor) / 10000) * 10000;
      const expAmount = Math.round((baseMonthlyExpenseByUnit[i] * m.factor) / 10000) * 10000;

      transactionsData.push({
        date: addMonths(now, m.offset, 12 + (i % 10)),
        type: "INCOME",
        category: "SEWA_KENDARAAN",
        amount: incAmount,
        description: `Akumulasi Pendapatan Sewa Bulanan ${vehicles[i].unitCode} - ${vehicles[i].name}`,
        paymentMethod: "TRANSFER",
        vehicleId: vehicles[i].id,
      });

      transactionsData.push({
        date: addMonths(now, m.offset, 18 + (i % 8)),
        type: "EXPENSE",
        category: i % 3 === 0 ? "SERVIS_OLI" : i % 3 === 1 ? "CUCI_MOBIL" : "ASURANSI",
        amount: expAmount,
        description: `Biaya Perawatan & Operasional Rutin ${vehicles[i].unitCode}`,
        paymentMethod: "TRANSFER",
        vehicleId: vehicles[i].id,
      });
    }
  }

  for (const t of transactionsData) {
    await prisma.transaction.create({ data: t });
  }

  console.log("Seed selesai: 10 Kendaraan, 7 Pelanggan, 10 Booking, 5 Riwayat Servis, & Data Arus Kas berhasil dibuat!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
