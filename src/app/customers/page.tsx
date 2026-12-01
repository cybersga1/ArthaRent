import { prisma } from "@/lib/prisma";
import {
  CustomersClient,
  type SerializedCustomer,
} from "@/components/customers/customers-client";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const customers = await prisma.customer.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      bookings: {
        include: { vehicle: true },
        orderBy: { endDate: "desc" },
      },
    },
  });

  const serialized: SerializedCustomer[] = customers.map((c) => {
    const active = c.bookings.find(
      (b) => b.status === "ACTIVE" || b.status === "BOOKED"
    );
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      address: c.address,
      ktpNumber: c.ktpNumber,
      simNumber: c.simNumber,
      verificationStatus: c.verificationStatus,
      isBlacklisted: c.isBlacklisted,
      blacklistReason: c.blacklistReason,
      notes: c.notes,
      totalBookings: c.bookings.length,
      activeBooking: active
        ? {
            bookingCode: active.bookingCode,
            vehicleName: active.vehicle.name,
            vehiclePlate: active.vehicle.plateNumber,
            endDate: active.endDate.toISOString(),
            totalPrice: active.totalPrice,
            paidAmount: active.paidAmount,
          }
        : null,
    };
  });

  return <CustomersClient customers={serialized} />;
}
