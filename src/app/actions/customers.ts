"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export interface CustomerInput {
  name: string;
  phone: string;
  address: string;
  ktpNumber: string;
  simNumber?: string;
  verificationStatus: "VERIFIED" | "PENDING" | "UNVERIFIED";
  isBlacklisted: boolean;
  blacklistReason?: string;
  notes?: string;
}

export async function createCustomerAction(input: CustomerInput) {
  try {
    const ktp = input.ktpNumber.trim();
    if (!input.name.trim() || !input.phone.trim() || !ktp) {
      return {
        ok: false,
        error: "Nama lengkap, nomor WhatsApp, dan No. KTP wajib diisi.",
      };
    }

    const existing = await prisma.customer.findUnique({
      where: { ktpNumber: ktp },
    });
    if (existing) {
      return {
        ok: false,
        error: `Nomor KTP ${ktp} sudah terdaftar atas nama ${existing.name}.`,
      };
    }

    await prisma.customer.create({
      data: {
        name: input.name.trim(),
        phone: input.phone.trim(),
        address: input.address.trim(),
        ktpNumber: ktp,
        simNumber: input.simNumber?.trim() || null,
        verificationStatus: input.verificationStatus,
        isBlacklisted: Boolean(input.isBlacklisted),
        blacklistReason: input.isBlacklisted
          ? input.blacklistReason?.trim() || "Penyewa bermasalah"
          : null,
        notes: input.notes?.trim() || null,
      },
    });

    revalidatePath("/customers");
    revalidatePath("/bookings");
    return { ok: true };
  } catch (err) {
    console.error("createCustomerAction error:", err);
    return { ok: false, error: "Gagal menyimpan data pelanggan." };
  }
}

export async function updateCustomerAction(id: string, input: CustomerInput) {
  try {
    const ktp = input.ktpNumber.trim();
    const conflict = await prisma.customer.findFirst({
      where: { ktpNumber: ktp, NOT: { id } },
    });
    if (conflict) {
      return {
        ok: false,
        error: `Nomor KTP ${ktp} sudah terdaftar atas nama ${conflict.name}.`,
      };
    }

    await prisma.customer.update({
      where: { id },
      data: {
        name: input.name.trim(),
        phone: input.phone.trim(),
        address: input.address.trim(),
        ktpNumber: ktp,
        simNumber: input.simNumber?.trim() || null,
        verificationStatus: input.verificationStatus,
        isBlacklisted: Boolean(input.isBlacklisted),
        blacklistReason: input.isBlacklisted
          ? input.blacklistReason?.trim() || "Penyewa bermasalah"
          : null,
        notes: input.notes?.trim() || null,
      },
    });

    revalidatePath("/customers");
    revalidatePath("/bookings");
    return { ok: true };
  } catch (err) {
    console.error("updateCustomerAction error:", err);
    return { ok: false, error: "Gagal memperbarui data pelanggan." };
  }
}

export async function toggleBlacklistAction(
  id: string,
  isBlacklisted: boolean,
  reason?: string
) {
  try {
    await prisma.customer.update({
      where: { id },
      data: {
        isBlacklisted,
        blacklistReason: isBlacklisted
          ? reason?.trim() || "Dimasukkan daftar hitam oleh Admin"
          : null,
      },
    });

    revalidatePath("/customers");
    revalidatePath("/bookings");
    return { ok: true };
  } catch (err) {
    console.error("toggleBlacklistAction error:", err);
    return { ok: false, error: "Gagal mengubah status blacklist pelanggan." };
  }
}

export async function deleteCustomerAction(id: string) {
  try {
    const activeBooking = await prisma.booking.findFirst({
      where: {
        customerId: id,
        status: { in: ["BOOKED", "ACTIVE"] },
      },
    });
    if (activeBooking) {
      return {
        ok: false,
        error: `Pelanggan masih memiliki sewa aktif/terjadwal (${activeBooking.bookingCode}).`,
      };
    }

    await prisma.customer.delete({ where: { id } });
    revalidatePath("/customers");
    revalidatePath("/bookings");
    return { ok: true };
  } catch (err) {
    console.error("deleteCustomerAction error:", err);
    return { ok: false, error: "Gagal menghapus data pelanggan." };
  }
}
