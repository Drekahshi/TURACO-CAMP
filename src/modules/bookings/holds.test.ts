import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { cancelBookingHold, createBookingHold, expireStaleHolds } from "./holds";
import { getExperienceAvailability } from "./queries";

describe("booking holds integration", () => {
  let orgAId = "";
  let orgBId = "";
  let expId = "";
  let sessionId = "";
  const expSlug = `test-archery-${crypto.randomUUID().slice(0, 8)}`;

  beforeAll(async () => {
    const [orgA, orgB] = await Promise.all([
      prisma.organization.create({
        data: { slug: `test-org-a-${crypto.randomUUID().slice(0, 6)}`, name: "Org A", config: {} },
      }),
      prisma.organization.create({
        data: { slug: `test-org-b-${crypto.randomUUID().slice(0, 6)}`, name: "Org B", config: {} },
      }),
    ]);
    orgAId = orgA.id;
    orgBId = orgB.id;

    const [cat, prov] = await Promise.all([
      prisma.experienceCategory.create({ data: { orgId: orgAId, slug: "test-cat", name: "Test" } }),
      prisma.experienceProvider.create({ data: { orgId: orgAId, displayName: "Test Provider" } }),
    ]);

    const startsAt = new Date(Date.now() + 86_400_000);
    const endsAt = new Date(startsAt.getTime() + 3_600_000);
    const exp = await prisma.experience.create({
      data: {
        orgId: orgAId,
        categoryId: cat.id,
        providerId: prov.id,
        slug: expSlug,
        title: "Test Capacity Archery",
        description: "Test capacity checks.",
        durationMin: 60,
        priceMinor: 150000,
        currency: "KES",
        capacity: 4,
        status: "PUBLISHED",
        sessions: { create: [{ startsAt, endsAt, status: "SCHEDULED" }] },
      },
      include: { sessions: true },
    });

    expId = exp.id;
    sessionId = exp.sessions[0]!.id;
  });

  afterAll(async () => {
    if (orgAId) await prisma.organization.delete({ where: { id: orgAId } }).catch(() => undefined);
    if (orgBId) await prisma.organization.delete({ where: { id: orgBId } }).catch(() => undefined);
  });

  it("prevents overselling under concurrent hold requests and supports idempotency", async () => {
    const key1 = `idem-${crypto.randomUUID()}`;
    const key2 = `idem-${crypto.randomUUID()}`;

    // Race two 3-seat holds for a 4-seat session: only one can succeed.
    const [r1, r2] = await Promise.all([
      createBookingHold(orgAId, 15, {
        sessionId,
        quantity: 3,
        guestName: "Alice",
        guestPhone: "0712345678",
        idempotencyKey: key1,
      }),
      createBookingHold(orgAId, 15, {
        sessionId,
        quantity: 3,
        guestName: "Bob",
        guestPhone: "0722345678",
        idempotencyKey: key2,
      }),
    ]);

    const successes = [r1, r2].filter((r) => r.ok);
    const failures = [r1, r2].filter((r) => !r.ok);
    expect(successes).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatchObject({ ok: false, code: "SOLD_OUT", spotsRemaining: 1 });

    // Idempotent replay returns the same booking without allocating extra seats.
    const winner = successes[0]!;
    if (winner.ok) {
      const replay = await createBookingHold(orgAId, 15, {
        sessionId,
        quantity: 3,
        guestName: "Alice",
        guestPhone: "0712345678",
        idempotencyKey: winner.booking.id === (r1.ok ? r1.booking.id : "") ? key1 : key2,
      });
      expect(replay.ok).toBe(true);
      if (replay.ok) {
        expect(replay.idempotent).toBe(true);
        expect(replay.booking.id).toBe(winner.booking.id);
      }

      const avail = await getExperienceAvailability(orgAId, expSlug);
      expect(avail?.sessions[0]?.spotsRemaining).toBe(1);

      // Cross-tenant booking / cancellation must fail with 404.
      const crossTenantCancel = await cancelBookingHold(orgBId, winner.booking.id, winner.booking.accessToken);
      expect(crossTenantCancel).toMatchObject({ ok: false, status: 404 });

      // Cancelling the hold immediately restores capacity to 4.
      const cancelled = await cancelBookingHold(orgAId, winner.booking.id, winner.booking.accessToken);
      expect(cancelled).toMatchObject({ ok: true, status: "CANCELLED" });
      const afterCancel = await getExperienceAvailability(orgAId, expSlug);
      expect(afterCancel?.sessions[0]?.spotsRemaining).toBe(4);
    }
  });

  it("excludes expired holds from reserved spots and sweeps them cleanly", async () => {
    const expiredBooking = await prisma.booking.create({
      data: {
        orgId: orgAId,
        experienceId: expId,
        sessionId,
        reference: `TRC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        idempotencyKey: `expired-${crypto.randomUUID()}`,
        accessToken: crypto.randomBytes(16).toString("hex"),
        status: "HELD",
        quantity: 4,
        unitPriceMinor: 150000,
        totalMinor: 600000,
        currency: "KES",
        guestName: "Expired User",
        guestPhone: "254700000001",
        holdExpiresAt: new Date(Date.now() - 60_000),
      },
    });

    const avail = await getExperienceAvailability(orgAId, expSlug);
    expect(avail?.sessions[0]?.spotsRemaining).toBe(4);

    await expireStaleHolds(new Date());
    const refreshed = await prisma.booking.findUnique({ where: { id: expiredBooking.id } });
    expect(refreshed?.status).toBe("EXPIRED");
  });
});
