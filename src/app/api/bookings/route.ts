import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getTenant } from "@/lib/tenant-context";
import { createBookingHold, createHoldInputSchema } from "@/modules/bookings/holds";
import { startPaymentForBooking } from "@/modules/bookings/payments";

export async function POST(request: Request) {
  const tenant = await getTenant();
  if (!tenant.config.modules.bookings) {
    return NextResponse.json({ error: "Online bookings are disabled for this site." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createHoldInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check your booking details.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const holdMinutes = tenant.config.booking.holdMinutes ?? 15;
  const holdResult = await createBookingHold(tenant.id, holdMinutes, parsed.data);
  if (!holdResult.ok) {
    return NextResponse.json(
      {
        error: holdResult.error,
        code: holdResult.code,
        ...(holdResult.spotsRemaining !== undefined ? { spotsRemaining: holdResult.spotsRemaining } : {}),
      },
      { status: holdResult.status }
    );
  }

  const paymentResult = await startPaymentForBooking({
    orgId: tenant.id,
    bookingId: holdResult.booking.id,
    accessToken: holdResult.booking.accessToken,
  });

  return NextResponse.json(
    {
      booking: holdResult.booking,
      mpesaMode: env.MPESA_ENV,
      payment: paymentResult.ok
        ? paymentResult.payment
        : { id: null, status: "FAILED", checkoutRequestId: null, customerMessage: paymentResult.error },
    },
    { status: holdResult.idempotent ? 200 : 201 }
  );
}
