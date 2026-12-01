import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTimeID(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function formatDateID(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function normalizeWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return "62" + digits.slice(1);
  }
  if (digits.startsWith("8")) {
    return "62" + digits;
  }
  return digits;
}

export function createWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizeWhatsAppNumber(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function calculateRentalPricing(params: {
  startDate: Date;
  endDate: Date;
  rate12h: number;
  rate24h: number;
  packageType: "LEPAS_KUNCI" | "DENGAN_SOPIR";
  driverFeePerDay: number;
  deliveryFee?: number;
  overtimeFee?: number;
  lateFine?: number;
  discount?: number;
}) {
  const diffMs = params.endDate.getTime() - params.startDate.getTime();
  const rawHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));

  let basePrice = 0;
  let billingLabel = "";

  if (rawHours <= 12) {
    basePrice = params.rate12h;
    billingLabel = `Paket 12 Jam (${rawHours} jam)`;
  } else {
    const fullDays = Math.floor(rawHours / 24);
    const remHours = rawHours % 24;

    if (remHours === 0) {
      basePrice = fullDays * params.rate24h;
      billingLabel = `${fullDays} Hari (${rawHours} jam)`;
    } else if (remHours <= 12) {
      // Compare fullDays*24h + 12h vs (fullDays+1)*24h, pick cheaper fair rate
      const combo = fullDays * params.rate24h + params.rate12h;
      const roundedDay = (fullDays + 1) * params.rate24h;
      if (combo <= roundedDay) {
        basePrice = combo;
        billingLabel =
          fullDays > 0
            ? `${fullDays} Hari + Paket 12 Jam (${rawHours} jam)`
            : `1 Hari (${rawHours} jam)`;
      } else {
        basePrice = roundedDay;
        billingLabel = `${fullDays + 1} Hari (${rawHours} jam)`;
      }
    } else {
      basePrice = (fullDays + 1) * params.rate24h;
      billingLabel = `${fullDays + 1} Hari (${rawHours} jam)`;
    }
  }

  const driverDays = Math.max(1, Math.ceil(rawHours / 24));
  const driverCost =
    params.packageType === "DENGAN_SOPIR"
      ? driverDays * params.driverFeePerDay
      : 0;

  const deliveryFee = params.deliveryFee ?? 0;
  const overtimeFee = params.overtimeFee ?? 0;
  const lateFine = params.lateFine ?? 0;
  const discount = params.discount ?? 0;

  const totalPrice = Math.max(
    0,
    basePrice + driverCost + deliveryFee + overtimeFee + lateFine - discount
  );

  return {
    durationHours: rawHours,
    billingLabel,
    basePrice,
    driverCost,
    deliveryFee,
    overtimeFee,
    lateFine,
    discount,
    totalPrice,
  };
}

export const MAX_FLEET_UNITS = 10;
