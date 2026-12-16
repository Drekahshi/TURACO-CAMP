import crypto from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/client";
import { env } from "@/lib/env";
import {
  extractCallbackMetadata,
  reconcileStkCallback,
  stkCallbackEnvelopeSchema,
  verifyWebhookToken,
} from "./webhook";

describe("M-PESA webhook parsing & reconciliation", () => {
  let orgId = "";
  let expId = "";
  let sessionId = "";

  beforeAll(async () => {
    const org = await prisma.organization.create({
      data: { slug: `test-wh-${crypto.randomUUID().slice(0, 6)}`, name: "WH Org", config: {} },
    });
    orgId = org.id;

    const [cat, prov] = await Promise.all([
      prisma.experienceCategory.create({ data: { orgId, slug: "wh-cat", name: "WH Cat" } }),
      prisma.experienceProvider.create({ data: { orgId, displayName: "WH Prov" } }),
    ]);

    const startsAt = new Date(Date.now() + 86_400_000);
    const endsAt = new Date(startsAt.getTime() + 3_600_000);
    const exp = await prisma.experience.create({
      data: {
        orgId,
        categoryId: cat.id,
        providerId: prov.id,
        slug: `wh-exp-${crypto.randomUUID().slice(0, 6)}`,
        title: "WH Walk",
        description: "Walk test.",
        durationMin: 60,
        priceMinor: 120000,
        currency: "KES",
        capacity: 2,
        status: "PUBLISHED",
        sessions: { create: [{ startsAt, endsAt, status: "SCHEDULED" }] },
      },
      include: { sessions: true },
    });

    expId = exp.id;
    sessionId = exp.sessions[0]!.id;
  });

  afterAll(async () => {
    if (orgId) await prisma.organization.delete({ where: { id: orgId } }).catch(() => undefined);
  });

  it("verifies constant-time webhook tokens and extracts callback metadata", () => {
    expect(verifyWebhookToken(env.MPESA_WEBHOOK_SECRET)).toBe(true);
    expect(verifyWebhookToken("wrong-token")).toBe(false);
    expect(verifyWebhookToken(null)).toBe(false);

    const parsed = stkCallbackEnvelopeSchema.parse({
      Body: {
        stkCallback: {
          MerchantRequestID: "mr-1",
          CheckoutRequestID: "cr-1",
          ResultCode: 0,
          ResultDesc: "The service request is processed successfully.",
          CallbackMetadata: {
            Item: [
              { Name: "Amount", Value: 1200 },
              { Name: "MpesaReceiptNumber", Value: "QKL89ABC12" },
              { Name: "PhoneNumber", Value: 254712345678 },
            ],
          },
        },
      },
    });
    expect(extractCallbackMetadata(parsed.Body.stkCallback.CallbackMetadata?.Item)).toEqual({
      mpesaReceiptNumber: "QKL89ABC12",
      amountKes: 1200,
      phoneNumber: "254712345678",
    });
  });

  it("confirms HELD booking on ResultCode 0 and replays idempotently", async () => {
    const checkoutId = `ws_CO_TEST_${crypto.randomUUID().slice(0, 8)}`;
    const booking = await prisma.booking.create({
      data: {
        orgId,
        experienceId: expId,
        sessionId,
        reference: `TRC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        idempotencyKey: `idem-${crypto.randomUUID()}`,
        accessToken: crypto.randomBytes(16).toString("hex"),
        status: "HELD",
        quantity: 1,
        unitPriceMinor: 120000,
        totalMinor: 120000,
        currency: "KES",
        guestName: "Test Guest",
        guestPhone: "254712345678",
        holdExpiresAt: new Date(Date.now() + 900_000),
        payments: {
          create: {
            orgId,
            provider: "MPESA_STK",
            status: "PENDING",
            amountMinor: 120000,
            currency: "KES",
            phoneNumber: "254712345678",
            checkoutRequestId: checkoutId,
          },
        },
      },
    });

    const payload = stkCallbackEnvelopeSchema.parse({
      Body: {
        stkCallback: {
          MerchantRequestID: "mr-confirm",
          CheckoutRequestID: checkoutId,
          ResultCode: 0,
          ResultDesc: "Success",
          CallbackMetadata: {
            Item: [
              { Name: "Amount", Value: 1200 },
              { Name: "MpesaReceiptNumber", Value: `RCPT${crypto.randomBytes(3).toString("hex").toUpperCase()}` },
            ],
          },
        },
      },
    });

    const first = await reconcileStkCallback(payload);
    expect(first).toEqual({
      ok: true,
      idempotent: false,
      bookingStatus: "CONFIRMED",
      paymentStatus: "SUCCEEDED",
    });

    const second = await reconcileStkCallback(payload);
    expect(second).toEqual({
      ok: true,
      idempotent: true,
      bookingStatus: "CONFIRMED",
      paymentStatus: "SUCCEEDED",
    });

    const updated = await prisma.booking.findUnique({
      where: { id: booking.id },
      include: { payments: true },
    });
    expect(updated?.status).toBe("CONFIRMED");
    expect(updated?.payments[0]?.mpesaReceiptNumber).toMatch(/^RCPT/);
  });

  it("marks late success callback as MANUAL_REVIEW when session capacity is already full", async () => {
    // Fill remaining 1 spot so session capacity (2) is full (1 already confirmed above + 1 here = 2).
    await prisma.booking.create({
      data: {
        orgId,
        experienceId: expId,
        sessionId,
        reference: `TRC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        idempotencyKey: `idem-${crypto.randomUUID()}`,
        accessToken: crypto.randomBytes(16).toString("hex"),
        status: "CONFIRMED",
        quantity: 1,
        unitPriceMinor: 120000,
        totalMinor: 120000,
        currency: "KES",
        guestName: "Full Guest",
        guestPhone: "254712345679",
        holdExpiresAt: new Date(Date.now() + 900_000),
      },
    });

    const lateCheckoutId = `ws_CO_LATE_${crypto.randomUUID().slice(0, 8)}`;
    await prisma.booking.create({
      data: {
        orgId,
        experienceId: expId,
        sessionId,
        reference: `TRC-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
        idempotencyKey: `idem-${crypto.randomUUID()}`,
        accessToken: crypto.randomBytes(16).toString("hex"),
        status: "EXPIRED",
        quantity: 1,
        unitPriceMinor: 120000,
        totalMinor: 120000,
        currency: "KES",
        guestName: "Late Guest",
        guestPhone: "254712345680",
        holdExpiresAt: new Date(Date.now() - 60_000),
        payments: {
          create: {
            orgId,
            provider: "MPESA_STK",
            status: "PENDING",
            amountMinor: 120000,
            currency: "KES",
            phoneNumber: "254712345680",
            checkoutRequestId: lateCheckoutId,
          },
        },
      },
    });

    const res = await reconcileStkCallback(
      stkCallbackEnvelopeSchema.parse({
        Body: {
          stkCallback: {
            MerchantRequestID: "mr-late",
            CheckoutRequestID: lateCheckoutId,
            ResultCode: 0,
            ResultDesc: "Success",
            CallbackMetadata: {
              Item: [
                { Name: "Amount", Value: 1200 },
                { Name: "MpesaReceiptNumber", Value: `LATE${crypto.randomBytes(3).toString("hex").toUpperCase()}` },
              ],
            },
          },
        },
      })
    );

    expect(res).toEqual({
      ok: true,
      idempotent: false,
      bookingStatus: "MANUAL_REVIEW",
      paymentStatus: "SUCCEEDED",
    });
  });
});
