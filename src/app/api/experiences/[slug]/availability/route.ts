import { NextResponse } from "next/server";
import { getTenant } from "@/lib/tenant-context";
import { getExperienceAvailability } from "@/modules/bookings/queries";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const tenant = await getTenant();
  if (!tenant.config.modules.bookings) {
    return NextResponse.json({ error: "Online bookings are disabled." }, { status: 403 });
  }

  const { slug } = await params;
  const availability = await getExperienceAvailability(tenant.id, slug);
  if (!availability) {
    return NextResponse.json({ error: "Experience not found." }, { status: 404 });
  }

  return NextResponse.json({
    ...availability,
    holdMinutes: tenant.config.booking.holdMinutes ?? 15,
  });
}
