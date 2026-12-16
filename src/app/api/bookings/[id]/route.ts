import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { getTenant } from "@/lib/tenant-context";
import { getAuthorizedBooking } from "@/modules/bookings/queries";
import { queryStkStatus } from "@/modules/payments/mpesa/client";
import { reconcileStkCallback } from "@/modules/payments/mpesa/webhook";

const lastStkQueryByCheckout = new Map<string, number>();

function readToken(request: Request): string | null {
  const url = new URL(request.url);
  return request.headers.get("x-booking-token") ?? url.searchParams.get("token");
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const tenant = await getTenant();
  const token = readToken(request);
  if (!token) {
    return NextResponse.json({ error: "Missing booking access token." }, { status: 401 });
  }

  const { id } = await params;
  let booking = await getAuthorizedBooking(tenant.id, id, token);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const latestPayment = booking.payments[0];
  const nowMs = Date.now();
  if (
    booking.status === "HELD" &&
    latestPayment &&
    latestPayment.status === "PENDING" &&
    latestPayment.checkoutRequestId &&
    nowMs - latestPayment.createdAt.getTime() > 20_000
  ) {
    const lastQueried = lastStkQueryByCheckout.get(latestPayment.checkoutRequestId) ?? 0;
    if (nowMs - lastQueried > 10_000) {
      lastStkQueryByCheckout.set(latestPayment.checkoutRequestId, nowMs);
      try {
        const queried = await queryStkStatus(latestPayment.checkoutRequestId);
        if (queried.status === "SETTLED") {
          await reconcileStkCallback({
            Body: {
              stkCallback: {
                MerchantRequestID: latestPayment.id,
                CheckoutRequestID: latestPayment.checkoutRequestId,
                ResultCode: queried.resultCode,
                ResultDesc: queried.resultDesc,
              },
            },
          });
          booking = (await getAuthorizedBooking(tenant.id, id, token)) ?? booking;
        }
      } catch (err) {
        // Opportunistic reconciliation — log and fall through to return stale booking data.
        console.error("[booking poll] STK reconciliation error:", err);
      }
    }
  }

  return NextResponse.json({ booking, mpesaMode: env.MPESA_ENV });
}
