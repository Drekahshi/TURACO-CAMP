import { prisma } from "@/lib/db/client";
import { minorToWholeKes } from "@/modules/bookings/pricing";
import { initiateStkPush } from "@/modules/payments/mpesa/client";
import { maskPhone, normalizeKenyanPhone } from "@/modules/payments/mpesa/phone";

export type StartPaymentResult =
  | {
      ok: true;
      payment: {
        id: string;
        status: string;
        checkoutRequestId: string | null;
        customerMessage: string;
      };
    }
  | { ok: false; status: number; error: string };

/** Creates a PaymentAttempt for an active HELD booking and dispatches M-PESA STK Push. */
export async function startPaymentForBooking(params: {
  orgId: string;
  bookingId: string;
  accessToken?: string;
  phoneOverride?: string;
  now?: Date;
}): Promise<StartPaymentResult> {
  const now = params.now ?? new Date();
  const booking = await prisma.booking.findFirst({
    where: {
      id: params.bookingId,
      orgId: params.orgId,
      ...(params.accessToken ? { accessToken: params.accessToken } : {}),
    },
    select: {
      id: true,
      orgId: true,
      reference: true,
      status: true,
      totalMinor: true,
      currency: true,
      guestPhone: true,
      holdExpiresAt: true,
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { id: true, status: true, checkoutRequestId: true, createdAt: true },
      },
    },
  });

  if (!booking) {
    return { ok: false, status: 404, error: "Booking not found." };
  }
  if (booking.status === "CONFIRMED") {
    return { ok: false, status: 409, error: "This booking is already confirmed." };
  }
  if (booking.status !== "HELD" || booking.holdExpiresAt <= now) {
    return { ok: false, status: 409, error: "This seat hold has expired. Please start a new booking." };
  }

  let targetPhone = booking.guestPhone;
  if (params.phoneOverride) {
    const normalized = normalizeKenyanPhone(params.phoneOverride);
    if (!normalized) {
      return { ok: false, status: 400, error: "Enter a valid Kenyan M-PESA number." };
    }
    targetPhone = normalized;
    if (normalized !== booking.guestPhone) {
      await prisma.booking.update({ where: { id: booking.id }, data: { guestPhone: normalized } });
    }
  }

  const latest = booking.payments[0];
  if (latest && latest.status === "PENDING" && now.getTime() - latest.createdAt.getTime() < 25_000) {
    return {
      ok: true,
      payment: {
        id: latest.id,
        status: latest.status,
        checkoutRequestId: latest.checkoutRequestId,
        customerMessage: "An M-PESA prompt was just sent. Please check your phone.",
      },
    };
  }

  const amountKes = minorToWholeKes(booking.totalMinor);
  const attempt = await prisma.paymentAttempt.create({
    data: {
      orgId: booking.orgId,
      bookingId: booking.id,
      provider: "MPESA_STK",
      status: "INITIATED",
      amountMinor: booking.totalMinor,
      currency: booking.currency,
      phoneNumber: targetPhone,
    },
    select: { id: true },
  });

  const stk = await initiateStkPush({
    phoneNumber: targetPhone,
    amountKes,
    accountReference: booking.reference,
    transactionDesc: "Oloolua Book",
  });

  if (!stk.ok) {
    await prisma.paymentAttempt.update({
      where: { id: attempt.id },
      data: { status: "FAILED", resultDesc: stk.error, completedAt: now },
    });
    console.warn("[mpesa] STK push failed", {
      orgId: booking.orgId,
      bookingId: booking.id,
      reference: booking.reference,
      phone: maskPhone(targetPhone),
      error: stk.error,
    });
    return { ok: false, status: 502, error: stk.error };
  }

  const updated = await prisma.paymentAttempt.update({
    where: { id: attempt.id },
    data: {
      status: "PENDING",
      merchantRequestId: stk.merchantRequestId,
      checkoutRequestId: stk.checkoutRequestId,
    },
    select: { id: true, status: true, checkoutRequestId: true },
  });

  return {
    ok: true,
    payment: {
      id: updated.id,
      status: updated.status,
      checkoutRequestId: updated.checkoutRequestId,
      customerMessage: stk.customerMessage,
    },
  };
}
