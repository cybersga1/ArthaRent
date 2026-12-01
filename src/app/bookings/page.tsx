import { prisma } from "@/lib/prisma";
import {
  BookingsClient,
  type BookingCustomerOption,
  type BookingVehicleOption,
  type SerializedBooking,
} from "@/components/bookings/bookings-client";

export const dynamic = "force-dynamic";

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = await searchParams;
  const initialNewOpen = resolvedParams.new === "1";
  const initialVehicleId =
    typeof resolvedParams.vehicleId === "string"
      ? resolvedParams.vehicleId
      : undefined;
  const initialDate =
    typeof resolvedParams.date === "string" ? resolvedParams.date : undefined;

  const [bookings, vehicles, customers] = await Promise.all([
    prisma.booking.findMany({
      include: {
        vehicle: true,
        customer: true,
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.vehicle.findMany({
      orderBy: { unitNumber: "asc" },
    }),
    prisma.customer.findMany({
      orderBy: { name: "asc" },
    }),
  ]);

  const serializedBookings: SerializedBooking[] = bookings.map((b) => ({
    id: b.id,
    bookingCode: b.bookingCode,
    vehicleId: b.vehicleId,
    vehicleUnitCode: b.vehicle.unitCode,
    vehicleName: b.vehicle.name,
    vehiclePlate: b.vehicle.plateNumber,
    vehicleOdometer: b.vehicle.odometer,
    customerId: b.customerId,
    customerName: b.customer.name,
    customerPhone: b.customer.phone,
    startDate: b.startDate.toISOString(),
    endDate: b.endDate.toISOString(),
    actualReturnDate: b.actualReturnDate
      ? b.actualReturnDate.toISOString()
      : null,
    packageType: b.packageType,
    driverName: b.driverName,
    durationHours: b.durationHours,
    basePrice: b.basePrice,
    driverCost: b.driverCost,
    deliveryFee: b.deliveryFee,
    overtimeFee: b.overtimeFee,
    lateFine: b.lateFine,
    discount: b.discount,
    totalPrice: b.totalPrice,
    paidAmount: b.paidAmount,
    paymentStatus: b.paymentStatus,
    status: b.status,
    pickupLocation: b.pickupLocation,
    guaranteeItem: b.guaranteeItem,
    notes: b.notes,
  }));

  const vehicleOptions: BookingVehicleOption[] = vehicles.map((v) => ({
    id: v.id,
    unitCode: v.unitCode,
    name: v.name,
    plateNumber: v.plateNumber,
    category: v.category,
    status: v.status,
    rate12h: v.rate12h,
    rate24h: v.rate24h,
    driverFeePerDay: v.driverFeePerDay,
    odometer: v.odometer,
  }));

  const customerOptions: BookingCustomerOption[] = customers.map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    ktpNumber: c.ktpNumber,
    verificationStatus: c.verificationStatus,
    isBlacklisted: c.isBlacklisted,
    blacklistReason: c.blacklistReason,
  }));

  return (
    <BookingsClient
      bookings={serializedBookings}
      vehicles={vehicleOptions}
      customers={customerOptions}
      initialNewOpen={initialNewOpen}
      initialVehicleId={initialVehicleId}
      initialDate={initialDate}
    />
  );
}
