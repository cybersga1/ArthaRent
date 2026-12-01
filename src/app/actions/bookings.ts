"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { calculateRentalPricing, formatDateTimeID } from "@/lib/utils";

export async function checkAvailabilityAction(params: {
  vehicleId: string;
  startDateIso: string;
  endDateIso: string;
  excludeBookingId?: string;
}) {
  const start = new Date(params.startDateIso);
  const end = new Date(params.endDateIso);

  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return { available: false, reason: "Format tanggal dan jam tidak valid." };
  }
  if (end <= start) {
    return {
      available: false,
      reason: "Waktu selesai sewa harus lebih besar dari waktu mulai sewa.",
    };
  }

  const vehicle = await prisma.vehicle.findUnique({
    where: { id: params.vehicleId },
  });
  if (!vehicle) {
    return { available: false, reason: "Unit kendaraan tidak ditemukan." };
  }
  if (vehicle.status === "MAINTENANCE") {
    return {
      available: false,
      reason: `${vehicle.unitCode} (${vehicle.name}) sedang dalam status MAINTENANCE / Perawatan.`,
    };
  }

  const overlapping = await prisma.booking.findFirst({
    where: {
      vehicleId: params.vehicleId,
      status: { in: ["BOOKED", "ACTIVE"] },
      ...(params.excludeBookingId ? { NOT: { id: params.excludeBookingId } } : {}),
      AND: [{ startDate: { lt: end } }, { endDate: { gt: start } }],
    },
    include: { customer: true },
  });

  if (overlapping) {
    return {
      available: false,
      reason: `Bentrok jadwal dengan ${overlapping.bookingCode} (${
        overlapping.customer.name
      }) pada ${formatDateTimeID(overlapping.startDate)} s.d. ${formatDateTimeID(
        overlapping.endDate
      )}.`,
    };
  }

  return { available: true, reason: "Unit tersedia untuk jadwal yang dipilih." };
}

export interface CreateBookingInput {
  vehicleId: string;
  customerId: string;
  startDate: string;
  endDate: string;
  packageType: "LEPAS_KUNCI" | "DENGAN_SOPIR";
  driverName?: string;
  deliveryFee: number;
  discount: number;
  paidAmount: number;
  paymentMethod: "TRANSFER" | "TUNAI" | "QRIS";
  initialStatus: "BOOKED" | "ACTIVE";
  pickupLocation?: string;
  guaranteeItem?: string;
  notes?: string;
}

export async function createBookingAction(input: CreateBookingInput) {
  try {
    const start = new Date(input.startDate);
    const end = new Date(input.endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
      return {
        ok: false,
        error: "Rentang tanggal dan jam sewa tidak valid.",
      };
    }

    const customer = await prisma.customer.findUnique({
      where: { id: input.customerId },
    });
    if (!customer) {
      return { ok: false, error: "Data pelanggan tidak ditemukan." };
    }
    if (customer.isBlacklisted) {
      return {
        ok: false,
        error: `Pelanggan ${customer.name} berstatus BLACKLIST (${
          customer.blacklistReason || "Bermasalah"
        }). Transaksi ditolak demi keamanan armada.`,
      };
    }

    const availability = await checkAvailabilityAction({
      vehicleId: input.vehicleId,
      startDateIso: start.toISOString(),
      endDateIso: end.toISOString(),
    });
    if (!availability.available) {
      return { ok: false, error: availability.reason };
    }

    const vehicle = await prisma.vehicle.findUnique({
      where: { id: input.vehicleId },
    });
    if (!vehicle) {
      return { ok: false, error: "Data kendaraan tidak ditemukan." };
    }

    const pricing = calculateRentalPricing({
      startDate: start,
      endDate: end,
      rate12h: vehicle.rate12h,
      rate24h: vehicle.rate24h,
      packageType: input.packageType,
      driverFeePerDay: vehicle.driverFeePerDay,
      deliveryFee: Number(input.deliveryFee) || 0,
      discount: Number(input.discount) || 0,
    });

    const paid = Math.max(0, Math.min(pricing.totalPrice, Number(input.paidAmount) || 0));
    const paymentStatus =
      paid <= 0 ? "UNPAID" : paid >= pricing.totalPrice ? "PAID" : "DP";

    const yearMonth = `${start.getFullYear()}${String(start.getMonth() + 1).padStart(
      2,
      "0"
    )}`;
    const randomSuffix = String(Math.floor(100 + Math.random() * 900));
    const count = await prisma.booking.count();
    const bookingCode = `INV-AR-${yearMonth}-${String(count + 1).padStart(
      3,
      "0"
    )}${randomSuffix.slice(0, 1)}`;

    const created = await prisma.$transaction(async (tx) => {
      // Double-check overlap inside transaction
      const conflict = await tx.booking.findFirst({
        where: {
          vehicleId: input.vehicleId,
          status: { in: ["BOOKED", "ACTIVE"] },
          AND: [{ startDate: { lt: end } }, { endDate: { gt: start } }],
        },
      });
      if (conflict) {
        throw new Error(`Bentrok jadwal terdeteksi (${conflict.bookingCode}).`);
      }

      const booking = await tx.booking.create({
        data: {
          bookingCode,
          vehicleId: vehicle.id,
          customerId: customer.id,
          startDate: start,
          endDate: end,
          packageType: input.packageType,
          driverName:
            input.packageType === "DENGAN_SOPIR"
              ? input.driverName?.trim() || "Sopir Artha Rent"
              : null,
          durationHours: pricing.durationHours,
          basePrice: pricing.basePrice,
          driverCost: pricing.driverCost,
          deliveryFee: pricing.deliveryFee,
          overtimeFee: 0,
          lateFine: 0,
          discount: pricing.discount,
          totalPrice: pricing.totalPrice,
          paidAmount: paid,
          paymentStatus,
          status: input.initialStatus,
          pickupLocation: input.pickupLocation?.trim() || "Garasi Artha Rent",
          guaranteeItem: input.guaranteeItem?.trim() || "KTP Asli",
          notes: input.notes?.trim() || null,
        },
      });

      if (input.initialStatus === "ACTIVE") {
        await tx.vehicle.update({
          where: { id: vehicle.id },
          data: { status: "RENTED" },
        });
      }

      if (paid > 0) {
        await tx.transaction.create({
          data: {
            date: new Date(),
            type: "INCOME",
            category: "SEWA_KENDARAAN",
            amount: paid,
            description: `${
              paymentStatus === "PAID" ? "Pelunasan" : "Pembayaran DP"
            } Sewa ${vehicle.unitCode} ${vehicle.name} (${bookingCode})`,
            paymentMethod: input.paymentMethod,
            vehicleId: vehicle.id,
            bookingId: booking.id,
          },
        });
      }

      return booking;
    });

    revalidatePath("/");
    revalidatePath("/bookings");
    revalidatePath("/vehicles");
    revalidatePath("/finance");

    return { ok: true, bookingId: created.id };
  } catch (err) {
    console.error("createBookingAction error:", err);
    const message =
      err instanceof Error ? err.message : "Gagal membuat pesanan sewa baru.";
    return { ok: false, error: message };
  }
}

export async function startBookingAction(bookingId: string) {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });
    if (!booking) return { ok: false, error: "Booking tidak ditemukan." };

    await prisma.$transaction([
      prisma.booking.update({
        where: { id: bookingId },
        data: { status: "ACTIVE" },
      }),
      prisma.vehicle.update({
        where: { id: booking.vehicleId },
        data: { status: "RENTED" },
      }),
    ]);

    revalidatePath("/");
    revalidatePath("/bookings");
    revalidatePath("/vehicles");
    return { ok: true };
  } catch (err) {
    console.error("startBookingAction error:", err);
    return { ok: false, error: "Gagal mengaktifkan status jalan kendaraan." };
  }
}

export async function completeBookingAction(params: {
  bookingId: string;
  overtimeFee: number;
  lateFine: number;
  settleRemainingPayment: boolean;
  paymentMethod: "TRANSFER" | "TUNAI" | "QRIS";
  returnOdometer?: number;
  notes?: string;
}) {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: params.bookingId },
      include: { vehicle: true },
    });
    if (!booking) return { ok: false, error: "Booking tidak ditemukan." };

    const overtime = Math.max(0, Number(params.overtimeFee) || 0);
    const fine = Math.max(0, Number(params.lateFine) || 0);

    const newTotal = Math.max(
      0,
      booking.basePrice +
        booking.driverCost +
        booking.deliveryFee +
        overtime +
        fine -
        booking.discount
    );

    const remainingToPay = Math.max(0, newTotal - booking.paidAmount);
    const finalPaid = params.settleRemainingPayment
      ? newTotal
      : booking.paidAmount;
    const finalPaymentStatus =
      finalPaid >= newTotal ? "PAID" : finalPaid > 0 ? "DP" : "UNPAID";

    await prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: booking.id },
        data: {
          status: "COMPLETED",
          actualReturnDate: new Date(),
          overtimeFee: overtime,
          lateFine: fine,
          totalPrice: newTotal,
          paidAmount: finalPaid,
          paymentStatus: finalPaymentStatus,
          notes: params.notes?.trim() || booking.notes,
        },
      });

      if (params.settleRemainingPayment && remainingToPay > 0) {
        const extraCharges = overtime + fine;
        const rentalRemainder = Math.max(0, remainingToPay - extraCharges);

        if (rentalRemainder > 0) {
          await tx.transaction.create({
            data: {
              date: new Date(),
              type: "INCOME",
              category: "SEWA_KENDARAAN",
              amount: rentalRemainder,
              description: `Pelunasan Sisa Sewa ${booking.vehicle.unitCode} (${booking.bookingCode})`,
              paymentMethod: params.paymentMethod,
              vehicleId: booking.vehicleId,
              bookingId: booking.id,
            },
          });
        }

        if (extraCharges > 0) {
          const collectedExtra = Math.min(remainingToPay, extraCharges);
          if (collectedExtra > 0) {
            await tx.transaction.create({
              data: {
                date: new Date(),
                type: "INCOME",
                category: "DENDA_OVERTIME",
                amount: collectedExtra,
                description: `Biaya Overtime / Denda Pengembalian ${booking.vehicle.unitCode} (${booking.bookingCode})`,
                paymentMethod: params.paymentMethod,
                vehicleId: booking.vehicleId,
                bookingId: booking.id,
              },
            });
          }
        }
      }

      // Check if another active booking exists for this vehicle right now
      const otherActive = await tx.booking.findFirst({
        where: {
          vehicleId: booking.vehicleId,
          status: "ACTIVE",
          NOT: { id: booking.id },
        },
      });

      await tx.vehicle.update({
        where: { id: booking.vehicleId },
        data: {
          status: otherActive ? "RENTED" : "AVAILABLE",
          ...(params.returnOdometer &&
          Number(params.returnOdometer) > booking.vehicle.odometer
            ? { odometer: Number(params.returnOdometer) }
            : {}),
        },
      });
    });

    revalidatePath("/");
    revalidatePath("/bookings");
    revalidatePath("/vehicles");
    revalidatePath("/finance");
    return { ok: true };
  } catch (err) {
    console.error("completeBookingAction error:", err);
    return { ok: false, error: "Gagal memproses pengembalian kendaraan." };
  }
}

export async function cancelBookingAction(bookingId: string) {
  try {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });
    if (!booking) return { ok: false, error: "Booking tidak ditemukan." };

    await prisma.$transaction(async (tx) => {
      await tx.booking.update({
        where: { id: bookingId },
        data: { status: "CANCELLED" },
      });

      const otherActive = await tx.booking.findFirst({
        where: {
          vehicleId: booking.vehicleId,
          status: "ACTIVE",
          NOT: { id: bookingId },
        },
      });

      if (!otherActive && booking.status === "ACTIVE") {
        await tx.vehicle.update({
          where: { id: booking.vehicleId },
          data: { status: "AVAILABLE" },
        });
      }
    });

    revalidatePath("/");
    revalidatePath("/bookings");
    revalidatePath("/vehicles");
    return { ok: true };
  } catch (err) {
    console.error("cancelBookingAction error:", err);
    return { ok: false, error: "Gagal membatalkan booking." };
  }
}
