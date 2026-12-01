"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";

export interface TransactionInput {
  date: string;
  type: "INCOME" | "EXPENSE";
  category: string;
  amount: number;
  description: string;
  paymentMethod: "TRANSFER" | "TUNAI" | "QRIS";
  vehicleId?: string;
}

export async function createTransactionAction(input: TransactionInput) {
  try {
    const amt = Math.max(0, Number(input.amount) || 0);
    if (amt <= 0 || !input.description.trim()) {
      return {
        ok: false,
        error: "Nominal dan keterangan transaksi wajib diisi dengan benar.",
      };
    }

    await prisma.transaction.create({
      data: {
        date: new Date(input.date),
        type: input.type,
        category: input.category,
        amount: amt,
        description: input.description.trim(),
        paymentMethod: input.paymentMethod,
        vehicleId: input.vehicleId || null,
      },
    });

    revalidatePath("/");
    revalidatePath("/finance");
    return { ok: true };
  } catch (err) {
    console.error("createTransactionAction error:", err);
    return { ok: false, error: "Gagal menyimpan pencatatan kas." };
  }
}

export async function deleteTransactionAction(id: string) {
  try {
    await prisma.transaction.delete({ where: { id } });
    revalidatePath("/");
    revalidatePath("/finance");
    return { ok: true };
  } catch (err) {
    console.error("deleteTransactionAction error:", err);
    return { ok: false, error: "Gagal menghapus transaksi keuangan." };
  }
}
