import { NextResponse } from "next/server";
import { getTenant } from "@/lib/tenant-context";
import { cancelBookingHold } from "@/modules/bookings/holds";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const tenant = await getTenant();
  const url = new URL(request.url);
  let token = request.headers.get("x-booking-token") ?? url.searchParams.get("token");

  if (!token) {
    try {
      const body = (await request.json()) as { token?: string };
      if (typeof body?.token === "string") token = body.token;
    } catch {
      // ignore empty body
    }
  }

  if (!token) {
    return NextResponse.json({ error: "Missing booking access token." }, { status: 401 });
  }

  const { id } = await params;
  const res = await cancelBookingHold(tenant.id, id, token);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }

  return NextResponse.json({ status: res.status });
}
