import type { Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/db/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

/** Sums seats currently reserved by confirmed bookings or unexpired holds. */
export async function getReservedSeatsBySession(
  db: DbClient,
  sessionIds: string[],
  now = new Date()
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (sessionIds.length === 0) return map;

  const grouped = await db.booking.groupBy({
    by: ["sessionId"],
    where: {
      sessionId: { in: sessionIds },
      OR: [{ status: "CONFIRMED" }, { status: "HELD", holdExpiresAt: { gt: now } }],
    },
    _sum: { quantity: true },
  });

  for (const row of grouped) {
    map.set(row.sessionId, row._sum.quantity ?? 0);
  }
  return map;
}

export async function getExperienceAvailability(orgId: string, slug: string, now = new Date()) {
  const experience = await prisma.experience.findFirst({
    where: { orgId, slug, status: "PUBLISHED", deletedAt: null },
    select: {
      id: true,
      slug: true,
      title: true,
      priceMinor: true,
      currency: true,
      capacity: true,
      sessions: {
        where: { status: "SCHEDULED", startsAt: { gt: now } },
        orderBy: { startsAt: "asc" },
        take: 12,
        select: { id: true, startsAt: true, endsAt: true },
      },
    },
  });

  if (!experience) return null;

  const reserved = await getReservedSeatsBySession(
    prisma,
    experience.sessions.map((s) => s.id),
    now
  );

  return {
    experienceId: experience.id,
    slug: experience.slug,
    title: experience.title,
    priceMinor: experience.priceMinor,
    currency: experience.currency,
    capacity: experience.capacity,
    sessions: experience.sessions.map((s) => {
      const taken = reserved.get(s.id) ?? 0;
      return {
        id: s.id,
        startsAt: s.startsAt,
        endsAt: s.endsAt,
        spotsRemaining: Math.max(0, experience.capacity - taken),
      };
    }),
  };
}

export function getAuthorizedBooking(orgId: string, bookingId: string, accessToken: string) {
  return prisma.booking.findFirst({
    where: { id: bookingId, orgId, accessToken },
    select: {
      id: true,
      orgId: true,
      reference: true,
      status: true,
      quantity: true,
      unitPriceMinor: true,
      totalMinor: true,
      currency: true,
      guestName: true,
      guestPhone: true,
      guestEmail: true,
      holdExpiresAt: true,
      confirmedAt: true,
      cancelledAt: true,
      createdAt: true,
      experience: {
        select: { id: true, slug: true, title: true, location: true, durationMin: true },
      },
      session: {
        select: { id: true, startsAt: true, endsAt: true },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 5,
        select: {
          id: true,
          status: true,
          amountMinor: true,
          currency: true,
          phoneNumber: true,
          checkoutRequestId: true,
          mpesaReceiptNumber: true,
          resultCode: true,
          resultDesc: true,
          createdAt: true,
          completedAt: true,
        },
      },
    },
  });
}

export type AuthorizedBooking = NonNullable<Awaited<ReturnType<typeof getAuthorizedBooking>>>;
