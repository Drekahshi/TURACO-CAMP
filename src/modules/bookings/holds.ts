import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { normalizeKenyanPhone } from "@/modules/payments/mpesa/phone";
import { runWithSessionLock } from "./locking";
import { computeBookingTotalMinor } from "./pricing";
import { getReservedSeatsBySession } from "./queries";

export const createHoldInputSchema = z.object({
  sessionId: z.string().min(1, "Select a session"),
  quantity: z.coerce.number().int().min(1, "At least 1 guest is required").max(100),
  guestName: z.string().trim().min(2, "Enter your full name").max(80),
  guestPhone: z.string().trim().min(9, "Enter a valid Kenyan M-PESA number").max(24),
  guestEmail: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  idempotencyKey: z.string().trim().min(8).max(100),
});

export type CreateHoldInput = z.infer<typeof createHoldInputSchema>;

function makeReference(): string {
  return `TRC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;
}

export type CreateHoldResult =
  | {
      ok: true;
      idempotent: boolean;
      booking: {
        id: string;
        reference: string;
        accessToken: string;
        status: string;
        quantity: number;
        unitPriceMinor: number;
        totalMinor: number;
        currency: string;
        guestPhone: string;
        holdExpiresAt: Date;
      };
    }
  | {
      ok: false;
      status: number;
      code: "INVALID_PHONE" | "NOT_FOUND" | "NOT_BOOKABLE" | "SOLD_OUT";
      error: string;
      spotsRemaining?: number;
    };

/**
 * Atomically reserves seats for `holdMinutes` inside a session lock.
 * Deduplicates retries by `(orgId, idempotencyKey)`.
 */
export async function createBookingHold(
  orgId: string,
  holdMinutes: number,
  input: CreateHoldInput,
  now = new Date()
): Promise<CreateHoldResult> {
  const normalizedPhone = normalizeKenyanPhone(input.guestPhone);
  if (!normalizedPhone) {
    return {
      ok: false,
      status: 400,
      code: "INVALID_PHONE",
      error: "Enter a valid Kenyan M-PESA number (e.g. 0712 345 678 or +254712345678).",
    };
  }

  const existing = await prisma.booking.findUnique({
    where: { orgId_idempotencyKey: { orgId, idempotencyKey: input.idempotencyKey } },
    select: {
      id: true,
      reference: true,
      accessToken: true,
      status: true,
      quantity: true,
      unitPriceMinor: true,
      totalMinor: true,
      currency: true,
      guestPhone: true,
      holdExpiresAt: true,
    },
  });

  if (existing) {
    return { ok: true, idempotent: true, booking: existing };
  }

  return runWithSessionLock(input.sessionId, async (tx) => {
    const insideExisting = await tx.booking.findUnique({
      where: { orgId_idempotencyKey: { orgId, idempotencyKey: input.idempotencyKey } },
      select: {
        id: true,
        reference: true,
        accessToken: true,
        status: true,
        quantity: true,
        unitPriceMinor: true,
        totalMinor: true,
        currency: true,
        guestPhone: true,
        holdExpiresAt: true,
      },
    });
    if (insideExisting) {
      return { ok: true, idempotent: true, booking: insideExisting };
    }

    const session = await tx.experienceSession.findFirst({
      where: {
        id: input.sessionId,
        experience: { orgId, status: "PUBLISHED", deletedAt: null },
      },
      select: {
        id: true,
        status: true,
        startsAt: true,
        experience: {
          select: {
            id: true,
            priceMinor: true,
            currency: true,
            capacity: true,
          },
        },
      },
    });

    if (!session) {
      return { ok: false, status: 404, code: "NOT_FOUND", error: "Session was not found." };
    }

    if (session.status !== "SCHEDULED" || session.startsAt <= now) {
      return {
        ok: false,
        status: 409,
        code: "NOT_BOOKABLE",
        error: "This session is no longer open for booking.",
      };
    }

    if (session.experience.priceMinor === null || session.experience.priceMinor <= 0) {
      return {
        ok: false,
        status: 409,
        code: "NOT_BOOKABLE",
        error: "Pricing for this experience has not been confirmed yet.",
      };
    }

    const totalMinor = computeBookingTotalMinor(session.experience.priceMinor, input.quantity);
    // Validate the total is a whole-shilling amount (required by M-PESA).
    if (totalMinor % 100 !== 0) {
      return {
        ok: false,
        status: 409,
        code: "NOT_BOOKABLE",
        error: "Booking total must be a whole shilling amount.",
      };
    }

    const reservedMap = await getReservedSeatsBySession(tx, [session.id], now);
    const taken = reservedMap.get(session.id) ?? 0;
    const spotsRemaining = Math.max(0, session.experience.capacity - taken);

    if (input.quantity > spotsRemaining) {
      return {
        ok: false,
        status: 409,
        code: "SOLD_OUT",
        spotsRemaining,
        error:
          spotsRemaining === 0
            ? "This session is fully booked."
            : `Only ${spotsRemaining} ${spotsRemaining === 1 ? "spot" : "spots"} remaining for this session.`,
      };
    }

    const holdExpiresAt = new Date(now.getTime() + holdMinutes * 60_000);
    const accessToken = crypto.randomBytes(24).toString("hex");
    const booking = await tx.booking.create({
      data: {
        orgId,
        experienceId: session.experience.id,
        sessionId: session.id,
        reference: makeReference(),
        idempotencyKey: input.idempotencyKey,
        accessToken,
        status: "HELD",
        quantity: input.quantity,
        unitPriceMinor: session.experience.priceMinor,
        totalMinor,
        currency: session.experience.currency,
        guestName: input.guestName,
        guestPhone: normalizedPhone,
        guestEmail: input.guestEmail,
        holdExpiresAt,
      },
      select: {
        id: true,
        reference: true,
        accessToken: true,
        status: true,
        quantity: true,
        unitPriceMinor: true,
        totalMinor: true,
        currency: true,
        guestPhone: true,
        holdExpiresAt: true,
      },
    });

    return { ok: true, idempotent: false, booking };
  });
}

export async function cancelBookingHold(orgId: string, bookingId: string, accessToken: string, now = new Date()) {
  const booking = await prisma.booking.findFirst({
    where: { id: bookingId, orgId, accessToken },
    select: { id: true, status: true },
  });
  if (!booking) {
    return { ok: false as const, status: 404, error: "Booking not found." };
  }
  if (booking.status === "CONFIRMED") {
    return { ok: false as const, status: 409, error: "Confirmed bookings cannot be cancelled online." };
  }
  if (booking.status === "CANCELLED" || booking.status === "EXPIRED") {
    return { ok: true as const, status: booking.status };
  }

  await prisma.$transaction([
    prisma.booking.update({
      where: { id: booking.id },
      data: { status: "CANCELLED", cancelledAt: now },
    }),
    prisma.paymentAttempt.updateMany({
      where: { bookingId: booking.id, status: { in: ["INITIATED", "PENDING"] } },
      data: { status: "FAILED", resultDesc: "Hold cancelled by visitor", completedAt: now },
    }),
  ]);

  return { ok: true as const, status: "CANCELLED" as const };
}

export async function expireStaleHolds(now = new Date()) {
  const stale = await prisma.booking.findMany({
    where: { status: "HELD", holdExpiresAt: { lte: now } },
    select: { id: true },
  });
  if (stale.length === 0) return { expiredCount: 0 };

  const ids = stale.map((b) => b.id);
  await prisma.$transaction([
    prisma.booking.updateMany({
      where: { id: { in: ids }, status: "HELD" },
      data: { status: "EXPIRED" },
    }),
    prisma.paymentAttempt.updateMany({
      where: { bookingId: { in: ids }, status: { in: ["INITIATED", "PENDING"] } },
      data: { status: "FAILED", resultDesc: "Hold expired before payment completed", completedAt: now },
    }),
  ]);

  return { expiredCount: ids.length };
}
