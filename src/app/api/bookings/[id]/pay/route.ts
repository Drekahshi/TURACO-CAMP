import { NextResponse } from "next/server";
import { z } from "zod";
import { getTenant } from "@/lib/tenant-context";
import { startPaymentForBooking } from "@/modules/bookings/payments";

const retrySchema = z.object({
  token: z.string().min(10).optional(),
  guestPhone: z.string().trim().min(9).max(24).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const tenant = await getTenant();
  if (!tenant.config.modules.bookings) {
    return NextResponse.json({ error: "Online bookings are disabled." }, { status: 403 });
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = retrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment retry payload." }, { status: 400 });
  }

  const token = request.headers.get("x-booking-token") ?? parsed.data.token;
  if (!token) {
    return NextResponse.json({ error: "Missing booking access token." }, { status: 401 });
  }

  const { id } = await params;
  const result = await startPaymentForBooking({
    orgId: tenant.id,
    bookingId: id,
    accessToken: token,
    phoneOverride: parsed.data.guestPhone,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ payment: result.payment });
}
