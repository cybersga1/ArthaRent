import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  PrintDocumentClient,
  type PrintableBookingData,
} from "@/components/bookings/print-document";

export const dynamic = "force-dynamic";

export default async function PrintBookingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      vehicle: true,
      customer: true,
    },
  });

  if (!booking) {
    notFound();
  }

  const serialized: PrintableBookingData = {
    id: booking.id,
    bookingCode: booking.bookingCode,
    createdAt: booking.createdAt.toISOString(),
    startDate: booking.startDate.toISOString(),
    endDate: booking.endDate.toISOString(),
    durationHours: booking.durationHours,
    packageType: booking.packageType,
    driverName: booking.driverName,
    basePrice: booking.basePrice,
    driverCost: booking.driverCost,
    deliveryFee: booking.deliveryFee,
    overtimeFee: booking.overtimeFee,
    lateFine: booking.lateFine,
    discount: booking.discount,
    totalPrice: booking.totalPrice,
    paidAmount: booking.paidAmount,
    paymentStatus: booking.paymentStatus,
    pickupLocation: booking.pickupLocation,
    guaranteeItem: booking.guaranteeItem,
    notes: booking.notes,
    vehicle: {
      unitCode: booking.vehicle.unitCode,
      name: booking.vehicle.name,
      plateNumber: booking.vehicle.plateNumber,
      year: booking.vehicle.year,
      color: booking.vehicle.color,
      transmission: booking.vehicle.transmission,
      category: booking.vehicle.category,
      odometer: booking.vehicle.odometer,
    },
    customer: {
      name: booking.customer.name,
      phone: booking.customer.phone,
      address: booking.customer.address,
      ktpNumber: booking.customer.ktpNumber,
      simNumber: booking.customer.simNumber,
    },
  };

  return <PrintDocumentClient data={serialized} />;
}
