"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { MAX_FLEET_UNITS } from "@/lib/utils";

export interface VehicleInput {
  unitNumber?: number;
  name: string;
  brand: string;
  category: "MOBIL" | "MOTOR";
  plateNumber: string;
  year: number;
  color: string;
  transmission: "Automatic" | "Manual";
  seats: number;
  rate12h: number;
  rate24h: number;
  driverFeePerDay: number;
  status: "AVAILABLE" | "RENTED" | "MAINTENANCE";
  odometer: number;
  stnkExpiry: string;
  taxExpiry: string;
  nextServiceDate?: string;
  nextOilChangeKm?: number;
  notes?: string;
}

export async function createVehicleAction(input: VehicleInput) {
  try {
    const currentCount = await prisma.vehicle.count();
    if (currentCount >= MAX_FLEET_UNITS) {
      return {
        ok: false,
        error: `Kapasitas penuh! Artha Rent dibatasi maksimal ${MAX_FLEET_UNITS} unit kendaraan aktif (saat ini sudah ${currentCount}/${MAX_FLEET_UNITS} unit). Hapus unit lama jika ingin mengganti armada.`,
      };
    }

    const plateNormalized = input.plateNumber.trim().toUpperCase();
    if (!input.name.trim() || !plateNormalized) {
      return { ok: false, error: "Nama kendaraan dan plat nomor wajib diisi." };
    }

    const existingPlate = await prisma.vehicle.findUnique({
      where: { plateNumber: plateNormalized },
    });
    if (existingPlate) {
      return {
        ok: false,
        error: `Plat nomor ${plateNormalized} sudah terdaftar pada ${existingPlate.unitCode}.`,
      };
    }

    // Determine available unit slot 1..10
    const existingUnits = await prisma.vehicle.findMany({
      select: { unitNumber: true },
    });
    const usedNumbers = new Set(existingUnits.map((u) => u.unitNumber));

    let assignedUnit = input.unitNumber;
    if (!assignedUnit || assignedUnit < 1 || assignedUnit > MAX_FLEET_UNITS || usedNumbers.has(assignedUnit)) {
      assignedUnit = undefined;
      for (let num = 1; num <= MAX_FLEET_UNITS; num++) {
        if (!usedNumbers.has(num)) {
          assignedUnit = num;
          break;
        }
      }
    }

    if (!assignedUnit) {
      return {
        ok: false,
        error: "Seluruh slot Unit 01 s.d. Unit 10 sudah terpakai.",
      };
    }

    const unitCode = `UNIT-${String(assignedUnit).padStart(2, "0")}`;

    await prisma.vehicle.create({
      data: {
        unitNumber: assignedUnit,
        unitCode,
        name: input.name.trim(),
        brand: input.brand.trim() || "Lainnya",
        category: input.category,
        plateNumber: plateNormalized,
        year: Number(input.year),
        color: input.color.trim(),
        transmission: input.transmission,
        seats: Number(input.seats) || (input.category === "MOTOR" ? 2 : 5),
        rate12h: Math.max(0, Number(input.rate12h)),
        rate24h: Math.max(0, Number(input.rate24h)),
        driverFeePerDay: Math.max(0, Number(input.driverFeePerDay) || 0),
        status: input.status,
        odometer: Math.max(0, Number(input.odometer) || 0),
        stnkExpiry: new Date(input.stnkExpiry),
        taxExpiry: new Date(input.taxExpiry),
        nextServiceDate: input.nextServiceDate ? new Date(input.nextServiceDate) : null,
        nextOilChangeKm: input.nextOilChangeKm ? Number(input.nextOilChangeKm) : null,
        notes: input.notes?.trim() || null,
      },
    });

    revalidatePath("/");
    revalidatePath("/vehicles");
    revalidatePath("/bookings");
    revalidatePath("/finance");

    return { ok: true };
  } catch (err) {
    console.error("createVehicleAction error:", err);
    return { ok: false, error: "Gagal menyimpan data kendaraan baru." };
  }
}

export async function updateVehicleAction(id: string, input: VehicleInput) {
  try {
    const plateNormalized = input.plateNumber.trim().toUpperCase();
    const conflictPlate = await prisma.vehicle.findFirst({
      where: {
        plateNumber: plateNormalized,
        NOT: { id },
      },
    });
    if (conflictPlate) {
      return {
        ok: false,
        error: `Plat nomor ${plateNormalized} sudah digunakan oleh ${conflictPlate.unitCode}.`,
      };
    }

    await prisma.vehicle.update({
      where: { id },
      data: {
        name: input.name.trim(),
        brand: input.brand.trim(),
        category: input.category,
        plateNumber: plateNormalized,
        year: Number(input.year),
        color: input.color.trim(),
        transmission: input.transmission,
        seats: Number(input.seats),
        rate12h: Math.max(0, Number(input.rate12h)),
        rate24h: Math.max(0, Number(input.rate24h)),
        driverFeePerDay: Math.max(0, Number(input.driverFeePerDay) || 0),
        status: input.status,
        odometer: Math.max(0, Number(input.odometer) || 0),
        stnkExpiry: new Date(input.stnkExpiry),
        taxExpiry: new Date(input.taxExpiry),
        nextServiceDate: input.nextServiceDate ? new Date(input.nextServiceDate) : null,
        nextOilChangeKm: input.nextOilChangeKm ? Number(input.nextOilChangeKm) : null,
        notes: input.notes?.trim() || null,
      },
    });

    revalidatePath("/");
    revalidatePath("/vehicles");
    revalidatePath("/bookings");
    return { ok: true };
  } catch (err) {
    console.error("updateVehicleAction error:", err);
    return { ok: false, error: "Gagal memperbarui data kendaraan." };
  }
}

export async function deleteVehicleAction(id: string) {
  try {
    const activeBooking = await prisma.booking.findFirst({
      where: {
        vehicleId: id,
        status: { in: ["ACTIVE", "BOOKED"] },
      },
    });
    if (activeBooking) {
      return {
        ok: false,
        error: `Tidak dapat menghapus unit karena masih memiliki jadwal sewa aktif/terjadwal (${activeBooking.bookingCode}). Selesaikan atau batalkan booking terlebih dahulu.`,
      };
    }

    await prisma.vehicle.delete({ where: { id } });

    revalidatePath("/");
    revalidatePath("/vehicles");
    revalidatePath("/bookings");
    revalidatePath("/finance");
    return { ok: true };
  } catch (err) {
    console.error("deleteVehicleAction error:", err);
    return { ok: false, error: "Gagal menghapus unit kendaraan." };
  }
}

export interface ServiceRecordInput {
  vehicleId: string;
  serviceDate: string;
  serviceType: string;
  description: string;
  workshop?: string;
  odometer?: number;
  cost: number;
  nextDueDate?: string;
  newTaxExpiry?: string;
  newStnkExpiry?: string;
  setVehicleStatus?: "AVAILABLE" | "MAINTENANCE";
  recordToFinance: boolean;
  paymentMethod?: "TRANSFER" | "TUNAI" | "QRIS";
}

export async function addServiceRecordAction(input: ServiceRecordInput) {
  try {
    const vehicle = await prisma.vehicle.findUnique({
      where: { id: input.vehicleId },
    });
    if (!vehicle) {
      return { ok: false, error: "Kendaraan tidak ditemukan." };
    }

    await prisma.$transaction(async (tx) => {
      await tx.serviceRecord.create({
        data: {
          vehicleId: input.vehicleId,
          serviceDate: new Date(input.serviceDate),
          serviceType: input.serviceType,
          description: input.description.trim(),
          workshop: input.workshop?.trim() || null,
          odometer: input.odometer ? Number(input.odometer) : vehicle.odometer,
          cost: Math.max(0, Number(input.cost)),
          nextDueDate: input.nextDueDate ? new Date(input.nextDueDate) : null,
        },
      });

      const updateData: Record<string, unknown> = {};
      if (input.odometer && Number(input.odometer) > vehicle.odometer) {
        updateData.odometer = Number(input.odometer);
      }
      if (input.nextDueDate && input.serviceType !== "PAJAK_STNK") {
        updateData.nextServiceDate = new Date(input.nextDueDate);
      }
      if (input.newTaxExpiry) {
        updateData.taxExpiry = new Date(input.newTaxExpiry);
      }
      if (input.newStnkExpiry) {
        updateData.stnkExpiry = new Date(input.newStnkExpiry);
      }
      if (input.setVehicleStatus && vehicle.status !== "RENTED") {
        updateData.status = input.setVehicleStatus;
      }

      if (Object.keys(updateData).length > 0) {
        await tx.vehicle.update({
          where: { id: input.vehicleId },
          data: updateData,
        });
      }

      if (input.recordToFinance && Number(input.cost) > 0) {
        const finCategory =
          input.serviceType === "PAJAK_STNK" ? "PAJAK_STNK" : "SERVIS_OLI";
        await tx.transaction.create({
          data: {
            date: new Date(input.serviceDate),
            type: "EXPENSE",
            category: finCategory,
            amount: Math.max(0, Number(input.cost)),
            description: `[${vehicle.unitCode}] ${input.description.trim()}${
              input.workshop ? ` - ${input.workshop.trim()}` : ""
            }`,
            paymentMethod: input.paymentMethod || "TRANSFER",
            vehicleId: vehicle.id,
          },
        });
      }
    });

    revalidatePath("/");
    revalidatePath("/vehicles");
    revalidatePath("/finance");
    return { ok: true };
  } catch (err) {
    console.error("addServiceRecordAction error:", err);
    return { ok: false, error: "Gagal mencatat riwayat perawatan kendaraan." };
  }
}
