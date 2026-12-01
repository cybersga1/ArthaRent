import { prisma } from "@/lib/prisma";
import {
  FinanceClient,
  type MonthlyChartDatum,
  type SerializedTransaction,
  type VehicleProfitabilityDatum,
} from "@/components/finance/finance-client";

export const dynamic = "force-dynamic";

export default async function FinancePage() {
  const [vehicles, transactions] = await Promise.all([
    prisma.vehicle.findMany({
      orderBy: { unitNumber: "asc" },
    }),
    prisma.transaction.findMany({
      include: { vehicle: true },
      orderBy: { date: "desc" },
    }),
  ]);

  // Build 6-month comparison chart data
  const now = new Date();
  const monthlySeries: MonthlyChartDatum[] = [];

  for (let offset = -5; offset <= 0; offset++) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const y = d.getFullYear();
    const m = d.getMonth();

    const label = new Intl.DateTimeFormat("id-ID", {
      month: "short",
      year: "2-digit",
    }).format(d);

    let inc = 0;
    let exp = 0;
    for (const tx of transactions) {
      if (tx.date.getFullYear() === y && tx.date.getMonth() === m) {
        if (tx.type === "INCOME") inc += tx.amount;
        else exp += tx.amount;
      }
    }

    monthlySeries.push({
      monthLabel: label,
      pemasukan: inc,
      pengeluaran: exp,
      labaBersih: inc - exp,
    });
  }

  // Build per-vehicle profitability across all 10 vehicles
  const vehiclePerformance: VehicleProfitabilityDatum[] = vehicles.map((v) => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.vehicleId === v.id) {
        if (tx.type === "INCOME") income += tx.amount;
        else expense += tx.amount;
      }
    }
    return {
      id: v.id,
      unitCode: v.unitCode,
      name: v.name,
      plateNumber: v.plateNumber,
      category: v.category,
      income,
      expense,
      netProfit: income - expense,
    };
  });

  const serializedTx: SerializedTransaction[] = transactions.map((t) => ({
    id: t.id,
    date: t.date.toISOString(),
    type: t.type,
    category: t.category,
    amount: t.amount,
    description: t.description,
    paymentMethod: t.paymentMethod,
    vehicleId: t.vehicleId,
    vehicleLabel: t.vehicle
      ? `${t.vehicle.unitCode} • ${t.vehicle.name}`
      : null,
  }));

  return (
    <FinanceClient
      monthlySeries={monthlySeries}
      vehiclePerformance={vehiclePerformance}
      transactions={serializedTx}
      vehicles={vehicles.map((v) => ({
        id: v.id,
        unitCode: v.unitCode,
        name: v.name,
      }))}
    />
  );
}
