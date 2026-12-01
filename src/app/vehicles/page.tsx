import { prisma } from "@/lib/prisma";
import {
  VehiclesClient,
  type SerializedVehicle,
} from "@/components/vehicles/vehicles-client";

export const dynamic = "force-dynamic";

export default async function VehiclesPage() {
  const vehicles = await prisma.vehicle.findMany({
    orderBy: { unitNumber: "asc" },
    include: {
      serviceRecords: {
        orderBy: { serviceDate: "desc" },
      },
    },
  });

  const serialized: SerializedVehicle[] = vehicles.map((v) => ({
    id: v.id,
    unitNumber: v.unitNumber,
    unitCode: v.unitCode,
    name: v.name,
    brand: v.brand,
    category: v.category,
    plateNumber: v.plateNumber,
    year: v.year,
    color: v.color,
    transmission: v.transmission,
    seats: v.seats,
    rate12h: v.rate12h,
    rate24h: v.rate24h,
    driverFeePerDay: v.driverFeePerDay,
    status: v.status,
    odometer: v.odometer,
    stnkExpiry: v.stnkExpiry.toISOString(),
    taxExpiry: v.taxExpiry.toISOString(),
    nextServiceDate: v.nextServiceDate ? v.nextServiceDate.toISOString() : null,
    nextOilChangeKm: v.nextOilChangeKm,
    notes: v.notes,
    serviceRecords: v.serviceRecords.map((sr) => ({
      id: sr.id,
      serviceDate: sr.serviceDate.toISOString(),
      serviceType: sr.serviceType,
      description: sr.description,
      workshop: sr.workshop,
      odometer: sr.odometer,
      cost: sr.cost,
      nextDueDate: sr.nextDueDate ? sr.nextDueDate.toISOString() : null,
    })),
  }));

  return <VehiclesClient vehicles={serialized} />;
}
