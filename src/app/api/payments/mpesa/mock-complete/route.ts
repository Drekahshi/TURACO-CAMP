import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { getTenant } from "@/lib/tenant-context";
import { minorToWholeKes } from "@/modules/bookings/pricing";
import { getAuthorizedBooking } from "@/modules/bookings/queries";
import { reconcileStkCallback } from "@/modules/payments/mpesa/webhook";

const mockSchema = z.object({
  bookingId: z.string().min(1),
  token: z.string().min(10),
  outcome: z.enum(["success", "cancel"]),
});

/** Dev-only helper when MPESA_ENV="mock" to drive the real webhook reconciler locally. */
export async function POST(request: Request) {
  if (env.MPESA_ENV !== "mock" || process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Mock payment endpoint is disabled." }, { status: 404 });
  }

  const tenant = await getTenant();
  const parsed = mockSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid mock payload." }, { status: 400 });
  }

  const booking = await getAuthorizedBooking(tenant.id, parsed.data.bookingId, parsed.data.token);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const pending = booking.payments.find((p) => p.status === "PENDING" && p.checkoutRequestId);
  if (!pending || !pending.checkoutRequestId) {
    return NextResponse.json({ error: "No pending M-PESA attempt to settle." }, { status: 409 });
  }

  const isSuccess = parsed.data.outcome === "success";
  const receipt = `MOCK${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
  const amountKes = minorToWholeKes(pending.amountMinor);

  const reconciled = await reconcileStkCallback({
    Body: {
      stkCallback: {
        MerchantRequestID: `MOCK-MR-${pending.id.slice(-6)}`,
        CheckoutRequestID: pending.checkoutRequestId,
        ResultCode: isSuccess ? 0 : 1032,
        ResultDesc: isSuccess
          ? "The service request is processed successfully."
          : "Request cancelled by user",
        ...(isSuccess
          ? {
              CallbackMetadata: {
                Item: [
                  { Name: "Amount", Value: amountKes },
                  { Name: "MpesaReceiptNumber", Value: receipt },
                  { Name: "PhoneNumber", Value: pending.phoneNumber },
                ],
              },
            }
          : {}),
      },
    },
  });

  if (!reconciled.ok) {
    return NextResponse.json({ error: reconciled.error }, { status: reconciled.status });
  }

  return NextResponse.json(reconciled);
}
