import { NextResponse } from "next/server";
import {
  reconcileStkCallback,
  stkCallbackEnvelopeSchema,
  verifyWebhookToken,
} from "@/modules/payments/mpesa/webhook";

export async function POST(request: Request) {
  const url = new URL(request.url);
  if (!verifyWebhookToken(url.searchParams.get("token"))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = stkCallbackEnvelopeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Malformed Daraja STK callback payload." }, { status: 400 });
  }

  const result = await reconcileStkCallback(parsed.data);
  if (!result.ok) {
    return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted (unknown CheckoutRequestID)" });
  }

  return NextResponse.json({
    ResultCode: 0,
    ResultDesc: "Accepted",
    bookingStatus: result.bookingStatus,
    paymentStatus: result.paymentStatus,
  });
}
