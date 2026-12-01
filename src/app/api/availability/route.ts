import { NextRequest, NextResponse } from "next/server";
import { checkAvailabilityAction } from "@/app/actions/bookings";
import { prisma } from "@/lib/prisma";
import { MAX_FLEET_UNITS } from "@/lib/utils";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const vehicleId = searchParams.get("vehicleId");
  const startDateIso = searchParams.get("start");
  const endDateIso = searchParams.get("end");

  if (!vehicleId || !startDateIso || !endDateIso) {
    const fleetCount = await prisma.vehicle.count();
    return NextResponse.json({
      company: "Artha Rent",
      maxFleetUnits: MAX_FLEET_UNITS,
      currentFleetUnits: fleetCount,
    });
  }

  const result = await checkAvailabilityAction({
    vehicleId,
    startDateIso,
    endDateIso,
  });

  return NextResponse.json(result);
}
