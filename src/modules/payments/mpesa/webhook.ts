import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { env } from "@/lib/env";
import { runWithSessionLock } from "@/modules/bookings/locking";
import { minorToWholeKes } from "@/modules/bookings/pricing";
import { getReservedSeatsBySession } from "@/modules/bookings/queries";

const callbackItemSchema = z.object({
  Name: z.string(),
  Value: z.union([z.string(), z.number()]).optional(),
});

export const stkCallbackEnvelopeSchema = z.object({
  Body: z.object({
    stkCallback: z.object({
      MerchantRequestID: z.string().min(1),
      CheckoutRequestID: z.string().min(1),
      ResultCode: z.coerce.number().int(),
      ResultDesc: z.string(),
      CallbackMetadata: z
        .object({
          Item: z.array(callbackItemSchema),
        })
        .optional(),
    }),
  }),
});

export type StkCallbackEnvelope = z.infer<typeof stkCallbackEnvelopeSchema>;

export function verifyWebhookToken(candidate: string | null): boolean {
  if (!candidate) return false;
  const expected = Buffer.from(env.MPESA_WEBHOOK_SECRET, "utf8");
  const actual = Buffer.from(candidate, "utf8");
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function extractCallbackMetadata(items: Array<{ Name: string; Value?: string | number }> = []) {
  const byName = new Map<string, string | number | undefined>();
  for (const item of items) {
    byName.set(item.Name, item.Value);
  }
  const receiptRaw = byName.get("MpesaReceiptNumber");
  const amountRaw = byName.get("Amount");
  const phoneRaw = byName.get("PhoneNumber");

  return {
    mpesaReceiptNumber: typeof receiptRaw === "string" && receiptRaw.trim() ? receiptRaw.trim() : null,
    amountKes: amountRaw !== undefined ? Number(amountRaw) : null,
    phoneNumber: phoneRaw !== undefined ? String(phoneRaw) : null,
  };
}

export type ReconcileResult =
  | { ok: false; status: 404; error: string }
  | { ok: true; idempotent: boolean; bookingStatus: string; paymentStatus: string };

/**
 * Reconciles a Daraja STK callback or STK Query settlement idempotently.
 * Handles late success callbacks without overselling session capacity.
 */
export async function reconcileStkCallback(
  envelope: StkCallbackEnvelope,
  now = new Date()
): Promise<ReconcileResult> {
  const cb = envelope.Body.stkCallback;
  const payment = await prisma.paymentAttempt.findUnique({
    where: { checkoutRequestId: cb.CheckoutRequestID },
    select: {
      id: true,
      status: true,
      amountMinor: true,
      booking: {
        select: {
          id: true,
          sessionId: true,
          status: true,
          quantity: true,
          holdExpiresAt: true,
        },
      },
    },
  });

  if (!payment) {
    return { ok: false, status: 404, error: "PaymentAttempt not found for CheckoutRequestID." };
  }

  if (payment.status === "SUCCEEDED" || payment.status === "FAILED") {
    return {
      ok: true,
      idempotent: true,
      bookingStatus: payment.booking.status,
      paymentStatus: payment.status,
    };
  }

  const rawCallback = envelope as unknown as Prisma.InputJsonValue;

  if (cb.ResultCode !== 0) {
    await prisma.paymentAttempt.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        resultCode: cb.ResultCode,
        resultDesc: cb.ResultDesc,
        rawCallback,
        completedAt: now,
      },
    });
    return {
      ok: true,
      idempotent: false,
      bookingStatus: payment.booking.status,
      paymentStatus: "FAILED",
    };
  }

  const meta = extractCallbackMetadata(cb.CallbackMetadata?.Item);
  const expectedKes = minorToWholeKes(payment.amountMinor);
  if (meta.amountKes !== null && Math.round(meta.amountKes) !== expectedKes) {
    await prisma.$transaction([
      prisma.paymentAttempt.update({
        where: { id: payment.id },
        data: {
          status: "FAILED",
          resultCode: cb.ResultCode,
          resultDesc: `Amount mismatch: expected KES ${expectedKes}, received ${meta.amountKes}`,
          mpesaReceiptNumber: meta.mpesaReceiptNumber,
          rawCallback,
          completedAt: now,
        },
      }),
      prisma.booking.update({
        where: { id: payment.booking.id },
        data: { status: "MANUAL_REVIEW" },
      }),
    ]);

    return {
      ok: true,
      idempotent: false,
      bookingStatus: "MANUAL_REVIEW",
      paymentStatus: "FAILED",
    };
  }

  return runWithSessionLock(payment.booking.sessionId, async (tx) => {
    const freshPayment = await tx.paymentAttempt.findUniqueOrThrow({
      where: { id: payment.id },
      select: {
        id: true,
        status: true,
        booking: {
          select: {
            id: true,
            sessionId: true,
            status: true,
            quantity: true,
            holdExpiresAt: true,
            session: { select: { experience: { select: { capacity: true } } } },
          },
        },
      },
    });

    if (freshPayment.status === "SUCCEEDED" || freshPayment.status === "FAILED") {
      return {
        ok: true as const,
        idempotent: true,
        bookingStatus: freshPayment.booking.status,
        paymentStatus: freshPayment.status,
      };
    }

    const b = freshPayment.booking;
    let nextBookingStatus: "CONFIRMED" | "MANUAL_REVIEW" = "CONFIRMED";

    if (b.status === "CONFIRMED") {
      nextBookingStatus = "CONFIRMED";
    } else if (b.status === "HELD" && b.holdExpiresAt > now) {
      nextBookingStatus = "CONFIRMED";
    } else {
      // Late callback after hold expiry or cancellation: verify capacity before confirming.
      const reservedMap = await getReservedSeatsBySession(tx, [b.sessionId], now);
      const taken = reservedMap.get(b.sessionId) ?? 0;
      const spotsRemaining = Math.max(0, b.session.experience.capacity - taken);
      nextBookingStatus = spotsRemaining >= b.quantity ? "CONFIRMED" : "MANUAL_REVIEW";
    }

    await tx.paymentAttempt.update({
      where: { id: freshPayment.id },
      data: {
        status: "SUCCEEDED",
        resultCode: cb.ResultCode,
        resultDesc: cb.ResultDesc,
        mpesaReceiptNumber: meta.mpesaReceiptNumber,
        rawCallback,
        completedAt: now,
      },
    });

    await tx.booking.update({
      where: { id: b.id },
      data: {
        status: nextBookingStatus,
        ...(nextBookingStatus === "CONFIRMED" ? { confirmedAt: now } : {}),
      },
    });

    return {
      ok: true as const,
      idempotent: false,
      bookingStatus: nextBookingStatus,
      paymentStatus: "SUCCEEDED",
    };
  });
}
