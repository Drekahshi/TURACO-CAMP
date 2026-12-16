# Product Requirements Document: Turaco Backend — Milestone 2 (Bookings, Seat Holds & M-PESA Daraja STK Push)

**Status:** Draft v1.0  
**Date:** 2026-12-14  
**Project:** Turaco (`c:\Users\Austin NAMUYE\OneDrive\Desktop\Turaco`)  
**Scope:** Milestone 2 Backend — Session availability, atomic seat holds, booking lifecycle, and Safaricom Daraja STK Push (Lipa na M-PESA Online) integration.

---

## 1. Overview & Objectives

Milestone 1 established the multi-tenant public marketplace templates (`/`, `/experiences`, `/experiences/[slug]`, and the placeholder `/experiences/[slug]/book`), host-based tenant resolution, and the core catalog schema (`Organization`, `OrganizationDomain`, `ExperienceCategory`, `ExperienceProvider`, `Experience`, `ExperienceMedia`, `ExperienceSession`).

Milestone 2 delivers the transactional booking and payment backend so visitors can reserve spots for scheduled sessions, pay in Kenyan Shillings (`KES`) via **M-PESA STK Push (Safaricom Daraja)**, and receive deterministic booking confirmation without double-booking or race conditions.

### Primary Goals
1. **Accurate live availability**: Compute spots remaining per `ExperienceSession` by accounting for confirmed bookings and active (unexpired) seat holds.
2. **Atomic seat holds**: Reserve capacity for `tenant.config.booking.holdMinutes` (default `15` minutes) inside a database transaction before triggering payment.
3. **M-PESA STK Push integration**: Initiate Daraja STK Push requests, verify asynchronous callbacks idempotently, and provide an STK Query fallback when callbacks are delayed.
4. **Multi-tenant & server-authoritative**: Enforce `orgId` tenant isolation, `modules.bookings` feature gating, and server-side price/total calculation (`Experience.priceMinor`) on every operation.
5. **Dual-database compatibility**: Support both SQLite (current local dev in `prisma/schema.prisma`) and PostgreSQL (production target) with minimal divergence.

### Non-Goals (Deferred to Later Milestones)
- Admin/staff/provider authentication, RBAC, and listing approval UI (Milestone 3/4).
- Cloudflare R2 media uploads for `ExperienceMedia` (Milestone 4).
- Card / aggregator fallback payments (Pesapal/Paystack).
- Publishing/stories backend (`modules.publishing`, Milestone 5b) and `training`, `conservation`, `water`, `agreements` modules.
- Automated B2C M-PESA refunds (late-callback conflicts will be flagged for manual review/refund in M2).

---

## 2. Current Codebase Baseline & Integration Points

| Existing Asset | Current State | Milestone 2 Integration |
| --- | --- | --- |
| `src/config/modules/tenant-config.ts` | Defines `modules.bookings`, `booking.holdMinutes` (1–60), `booking.currency` (`"KES"`). | Gate booking routes/APIs on `tenant.config.modules.bookings`; use `holdMinutes ?? 15`. |
| `src/lib/tenant-context.ts` | `getTenant()` resolves `Tenant` from request host (`404` on unknown host). | Scope all booking queries, session lookups, and mutations to `tenant.id`. |
| `src/lib/money.ts` | `formatMoney(minor, currency)` and `PRICING_UNIT_LABEL = "per person"`. | Store `unitPriceMinor` and `totalMinor` as integer minor units (cents). Compute STK Push whole-shilling amount as `Math.round(totalMinor / 100)`. |
| `src/modules/marketplace/queries.ts` | `getExperienceDetail()` fetches up to 6 `SCHEDULED` future sessions (`id`, `startsAt`, `endsAt`). | Augment session query with `spotsRemaining` (`capacity - reservedSeats`). |
| `src/app/(public)/experiences/[slug]/page.tsx` | Checks `priceMinor !== null && sessions.length > 0`; links to `/experiences/[slug]/book`. | Disable/label sold-out sessions (`spotsRemaining === 0`) and reflect live availability. |
| `src/app/(public)/experiences/[slug]/book/page.tsx` | Placeholder page ("Online booking is not open yet"). | Replace with interactive session selector, quantity & guest details form, STK Push prompt status, and confirmation view. |
| `src/lib/env.ts` | Validates `DATABASE_URL` and `CANONICAL_ORIGIN`. | Extend with Daraja & cron environment variables (Section 6). |

---

## 3. Core Functional Requirements

### 3.1 Session Availability & Capacity Rules
- An `Experience` is bookable only when:
  1. `tenant.config.modules.bookings === true`
  2. `experience.orgId === tenant.id`
  3. `experience.status === "PUBLISHED"` and `experience.deletedAt === null`
  4. `experience.priceMinor !== null` and `experience.priceMinor > 0`
  5. `session.status === "SCHEDULED"` and `session.startsAt > now()`
- **Reserved seats** for a session = `SUM(booking.quantity)` where:
  - `booking.status === "CONFIRMED"`, **OR**
  - `booking.status === "HELD"` and `booking.holdExpiresAt > now()`
- **Spots remaining** = `Math.max(0, experience.capacity - reservedSeats)`.
- Requested `quantity` must be an integer `>= 1` and `<= spotsRemaining` (and optionally capped at `experience.capacity`).

### 3.2 Seat Hold & Booking Lifecycle
```text
             create hold (tx)
  [Visitor] -------------------> HELD (holdExpiresAt = now + holdMinutes)
                                  |
         +------------------------+------------------------+
         | STK callback ResultCode=0                       | holdExpiresAt <= now
         | (or STK Query success)                          | (or user cancels / STK fails)
         v                                                 v
     CONFIRMED                                      EXPIRED / FAILED
  (mpesaReceiptNumber set)                      (seats released immediately)
```

1. **Creating a Hold (`HELD`)**:
   - Accepts `experienceId` (or `slug`), `sessionId`, `quantity`, `guestName`, `guestPhone`, `guestEmail` (optional), and a client-generated `idempotencyKey`.
   - If a booking already exists for `(orgId, idempotencyKey)`, return that existing booking instead of creating a duplicate.
   - Inside a database transaction:
     - Re-read the `Experience` and `ExperienceSession` scoped to `orgId`.
     - Recompute `reservedSeats` (including unexpired `HELD` and `CONFIRMED` rows).
     - Reject with `409 Conflict` if `quantity > spotsRemaining`.
     - Snapshot `unitPriceMinor = experience.priceMinor`, `currency = experience.currency`, and `totalMinor = unitPriceMinor * quantity`.
     - Generate a short human-readable booking reference (e.g., `TRC-8F4K2M`).
     - Insert `Booking` (`status: "HELD"`, `holdExpiresAt: now + holdMinutes`).
2. **Initiating STK Push**:
   - Immediately after committing the `HELD` booking (never holding a DB transaction open during external HTTP calls to Safaricom):
     - Create a `PaymentAttempt` (`status: "PENDING"`, `amountMinor: totalMinor`, `phoneE164`).
     - Call Safaricom Daraja STK Push API.
     - Store `merchantRequestId` and `checkoutRequestId` on `PaymentAttempt`.
     - If Daraja synchronously rejects the request (network error or non-`0` `ResponseCode`), mark the `PaymentAttempt` as `FAILED` and allow the user to retry within the remaining hold window (or cancel/release the hold).
3. **Payment Confirmation & Late Callbacks**:
   - When Daraja sends a callback (`ResultCode === 0`):
     - If `Booking` is `HELD` (whether slightly past `holdExpiresAt` or not, check capacity first!):
       - If `booking.holdExpiresAt > now()` -> transition `Booking` to `CONFIRMED` and `PaymentAttempt` to `SUCCEEDED`.
       - If `booking.holdExpiresAt <= now()` (late payment after hold expired): check remaining capacity inside a transaction. If `spotsRemaining >= booking.quantity`, confirm the booking anyway; otherwise mark `PaymentAttempt` as `SUCCEEDED` and `Booking` as `MANUAL_REVIEW` (paid but oversold — requires operator refund/reassignment) so money is never lost and capacity is never silently exceeded.
     - If callback is already processed (`PaymentAttempt.status === "SUCCEEDED"`), return `200 OK` idempotently.
   - When Daraja returns a non-zero `ResultCode` (e.g., `1032` cancelled by user, `1` insufficient balance, `1037` timeout):
     - Mark `PaymentAttempt` as `FAILED` with `resultCode` and `resultDesc`.
     - Keep `Booking` in `HELD` until `holdExpiresAt` so the visitor can retry payment without re-entering details, OR provide an explicit "Cancel hold" action to release seats immediately.
4. **Hold Expiration**:
   - Capacity queries always filter `holdExpiresAt > now()`, so expired holds release seats **immediately** at read/write time without waiting for a background job.
   - An explicit sweep endpoint (`POST /api/internal/cron/expire-holds`) transitions stale `HELD` rows (`holdExpiresAt <= now()`) to `EXPIRED` for clean reporting and auditability.

### 3.3 Phone Number & Amount Rules
- **Phone normalization**: Accept `07XXXXXXXX`, `01XXXXXXXX`, `+2547XXXXXXXX`, `+2541XXXXXXXX`, `2547XXXXXXXX`, `2541XXXXXXXX` (stripping spaces/hyphens). Normalize to `254[17]\d{8}` for Daraja `PartyA` / `PhoneNumber`. Reject invalid numbers with `400 Bad Request`.
- **Currency & Amounts**:
  - `Experience.priceMinor` is stored in minor units (e.g. `150000` = `KES 1,500`).
  - M-PESA Daraja expects **whole KES integers** (`>= 1`).
  - Validate `totalMinor % 100 === 0` (or document rounding policy; for KES pricing in M1 whole shillings are standard, e.g., `maximumFractionDigits: 0` in `src/lib/money.ts`).

---

## 4. Data Model Additions (`prisma/schema.prisma`)

Add the following enums and models while preserving all Milestone 1 models:

```prisma
enum BookingStatus {
  HELD
  CONFIRMED
  EXPIRED
  CANCELLED
  MANUAL_REVIEW
}

enum PaymentProvider {
  MPESA_STK
}

enum PaymentStatus {
  INITIATED
  PENDING
  SUCCEEDED
  FAILED
}

model Booking {
  id             String            @id @default(cuid())
  orgId          String
  experienceId   String
  sessionId      String
  reference      String            @unique
  idempotencyKey String
  accessToken    String            @unique
  status         BookingStatus     @default(HELD)
  quantity       Int
  unitPriceMinor Int
  totalMinor     Int
  currency       String            @default("KES")
  guestName      String
  guestPhone     String
  guestEmail     String?
  holdExpiresAt  DateTime
  confirmedAt    DateTime?
  cancelledAt    DateTime?
  createdAt      DateTime          @default(now())
  updatedAt      DateTime          @updatedAt
  org            Organization      @relation(fields: [orgId], references: [id], onDelete: Cascade)
  experience     Experience        @relation(fields: [experienceId], references: [id], onDelete: Restrict)
  session        ExperienceSession @relation(fields: [sessionId], references: [id], onDelete: Restrict)
  payments       PaymentAttempt[]

  @@unique([orgId, idempotencyKey])
  @@index([sessionId, status, holdExpiresAt])
  @@index([orgId, status, createdAt])
}

model PaymentAttempt {
  id                 String          @id @default(cuid())
  orgId              String
  bookingId          String
  provider           PaymentProvider @default(MPESA_STK)
  status             PaymentStatus   @default(INITIATED)
  amountMinor        Int
  currency           String          @default("KES")
  phoneNumber        String
  merchantRequestId  String?
  checkoutRequestId  String?         @unique
  mpesaReceiptNumber String?         @unique
  resultCode         Int?
  resultDesc         String?
  rawCallback        Json?
  completedAt        DateTime?
  createdAt          DateTime        @default(now())
  updatedAt          DateTime        @updatedAt
  org                Organization    @relation(fields: [orgId], references: [id], onDelete: Cascade)
  booking            Booking         @relation(fields: [bookingId], references: [id], onDelete: Cascade)

  @@index([bookingId, createdAt])
}
```

### Concurrency Note (SQLite vs. PostgreSQL)
- **PostgreSQL (production)**: Inside `prisma.$transaction`, acquire a row-level lock on the target `ExperienceSession` row (`SELECT id FROM "ExperienceSession" WHERE id = $1 FOR UPDATE`) before summing `Booking` rows. This guarantees serialized capacity checks per session without failing unrelated sessions.
- **SQLite (local dev)**: Prisma's interactive `$transaction` with `BEGIN IMMEDIATE` (or serialized retry on write conflict) prevents concurrent overselling on a single SQLite file. Keep the lock helper behind a small repository function (`src/modules/bookings/locking.ts`) so switching `DATABASE_URL` between SQLite and Postgres requires no business-logic changes.

---

## 5. API & Route Specifications

All public endpoints resolve `tenant` via `getTenant()` (`Host` header) and return `404` if the host is unknown or `403` if `tenant.config.modules.bookings` is `false`.

### 5.1 `GET /api/experiences/[slug]/availability`
Returns upcoming `SCHEDULED` sessions for a published experience with live `spotsRemaining`.
- **Response `200`**:
  ```json
  {
    "experienceId": "cm...",
    "priceMinor": 150000,
    "currency": "KES",
    "capacity": 10,
    "holdMinutes": 15,
    "sessions": [
      {
        "id": "cm...",
        "startsAt": "2026-12-15T07:00:00.000Z",
        "endsAt": "2026-12-15T08:00:00.000Z",
        "spotsRemaining": 7
      }
    ]
  }
  ```

### 5.2 `POST /api/bookings`
Creates a `HELD` booking atomically and initiates the initial M-PESA STK Push.
- **Request body (Zod-validated)**:
  ```json
  {
    "sessionId": "cm...",
    "quantity": 2,
    "guestName": "Amina Wanjiku",
    "guestPhone": "0712345678",
    "guestEmail": "amina@example.com",
    "idempotencyKey": "550e8400-e29b-41d4-a716-446655440000"
  }
  ```
- **Responses**:
  - `201 Created`: `{ bookingId, reference, accessToken, status, totalMinor, currency, holdExpiresAt, payment: { id, status, checkoutRequestId } }`
  - `400 Bad Request`: Validation error (invalid phone, quantity `< 1`, missing fields)
  - `404 Not Found`: Unknown tenant, unpublished/unpriced experience, or invalid session
  - `409 Conflict`: Not enough `spotsRemaining`

### 5.3 `POST /api/bookings/[id]/pay`
Retries an M-PESA STK Push for an existing `HELD` booking (requires matching `accessToken` header or query param).
- Rejects if `booking.status !== "HELD"` or `holdExpiresAt <= now()`.
- Prevents duplicate active prompts if a `PENDING` `PaymentAttempt` was created within the last 30 seconds.
- Optionally allows updating `guestPhone` before retrying.

### 5.4 `GET /api/bookings/[id]?token=<accessToken>`
Polls booking & latest payment status for the booking UI.
- Authorization: Requires `booking.accessToken === token` and `booking.orgId === tenant.id` (prevents enumeration of guest PII by `id`).
- **STK Query Fallback**: If `booking.status === "HELD"`, latest `PaymentAttempt.status === "PENDING"`, and `now() - payment.createdAt > 20s`, server triggers Daraja `stkpushquery` (rate-limited, e.g., at most once every 10s) and reconciles the result using the same state machine as the webhook.

### 5.5 `POST /api/bookings/[id]/cancel`
Allows the visitor (with valid `accessToken`) to release an active `HELD` booking immediately (`status: "CANCELLED"`), freeing spots for other visitors. (Cancelling already-`CONFIRMED` bookings is out of scope for self-service in M2.)

### 5.6 `POST /api/webhooks/mpesa/stk?token=<MPESA_WEBHOOK_SECRET>`
Receives Safaricom Daraja STK callback (`Body.stkCallback`).
- **Auth**: Validate `token` query parameter against `env.MPESA_WEBHOOK_SECRET` using constant-time comparison (`crypto.timingSafeEqual`).
- **Lookup**: Find `PaymentAttempt` by `checkoutRequestId` (do **not** rely on `Host` header since Safaricom hits the shared callback domain).
- **Idempotency**: If `PaymentAttempt.status` is already `SUCCEEDED` or `FAILED`, log and return `{ ResultCode: 0, ResultDesc: "Accepted" }`.
- **Reconciliation**:
  - Parse `ResultCode`, `ResultDesc`, and `CallbackMetadata.Item` (`MpesaReceiptNumber`, `Amount`, `PhoneNumber`, `TransactionDate`).
  - Verify `Amount` matches `Math.round(payment.amountMinor / 100)`.
  - Run transactional state update (`CONFIRMED` or `MANUAL_REVIEW` on `ResultCode === 0`; `FAILED` otherwise).
- Always respond `200 OK` `{ ResultCode: 0, ResultDesc: "Accepted" }` once validated so Daraja does not retry indefinitely.

### 5.7 `POST /api/internal/cron/expire-holds`
Protected by `Authorization: Bearer <CRON_SECRET>`. Marks `Booking` rows where `status = "HELD"` and `holdExpiresAt <= now()` as `"EXPIRED"` and any associated `PENDING` `PaymentAttempt` rows older than the hold as `"FAILED"`.

---

## 6. Safaricom Daraja Integration & Configuration

### Environment Variables (`src/lib/env.ts`)
| Variable | Purpose |
| --- | --- |
| `MPESA_ENV` | `"sandbox"` \| `"production"` \| `"mock"` (for local offline dev/tests) |
| `MPESA_CONSUMER_KEY` | Daraja OAuth app consumer key |
| `MPESA_CONSUMER_SECRET` | Daraja OAuth app consumer secret |
| `MPESA_SHORTCODE` | Business ShortCode (`174379` in sandbox) |
| `MPESA_PASSKEY` | Lipa na M-PESA Online Passkey |
| `MPESA_TRANSACTION_TYPE` | `"CustomerPayBillOnline"` \| `"CustomerBuyGoodsOnline"` |
| `MPESA_CALLBACK_BASE_URL` | Public HTTPS origin (e.g., `https://...` or tunnel URL in dev) |
| `MPESA_WEBHOOK_SECRET` | Secret token appended to `CallBackURL` query string |
| `CRON_SECRET` | Bearer token for hold-expiration sweep |

### Adapter Pattern (`src/modules/payments/mpesa/`)
- `client.ts`: OAuth token cache (`expires_in - 60s`), `initiateStkPush()`, `queryStkStatus()`.
- `mock.ts`: Optional `"mock"` mode for local development without Safaricom network/ngrok (simulates callback after 3s or via a dev trigger endpoint), disabled when `NODE_ENV === "production"`.
- `phone.ts`: Pure Kenyan phone validator & normalizer (`normalizeKenyanPhone()`).
- `webhook.ts`: Zod schema for `stkCallback` + metadata extractor + signature/token check.

---

## 7. Security, Reliability & Observability

1. **No PII Leakage**: Never expose `guestPhone`, `guestEmail`, or `Booking` records without validating `accessToken` + `orgId`.
2. **No Client-Trusted Money/Status**: Prices, totals, currency, and payment status are computed and updated strictly server-side.
3. **Structured Logging**: Log `orgId`, `bookingId`, `reference`, `checkoutRequestId`, `resultCode`, and latency on every booking/payment transition (mask phone numbers as `2547****5678` in logs).
4. **Rate Limiting**: Apply per-IP / per-session rate limits on `POST /api/bookings` and `POST /api/bookings/[id]/pay` to prevent hold-exhaustion griefing (holding all seats without paying).

---

## 8. Testing & Verification Plan

1. **Unit Tests (Vitest)**:
   - `phone.test.ts`: Kenyan mobile prefix normalization & rejection of invalid numbers.
   - `pricing.test.ts`: Integer minor-unit multiplication, null-price rejection, whole-shilling Daraja conversion.
   - `webhook.test.ts`: Parsing Daraja `ResultCode = 0` (`CallbackMetadata`) and failure codes (`1032`, `1`, `1037`).
2. **Integration Tests (Vitest + SQLite test DB)**:
   - Concurrent `createBookingHold` calls competing for the last 2 spots: verify exactly 1 succeeds and 1 gets `409 Conflict` (no overselling).
   - Expired hold (`holdExpiresAt <= now()`) immediately frees seats for subsequent bookings.
   - Idempotent `POST /api/bookings` with identical `idempotencyKey`.
   - Idempotent webhook replay (`POST /api/webhooks/mpesa/stk` sent twice).
   - Late success callback on an expired hold when session is full -> transitions booking to `MANUAL_REVIEW` instead of overselling.
   - Cross-tenant isolation: tenant A cannot book or view tenant B's sessions/bookings.
3. **Manual Sandbox Verification**:
   - Start Next.js dev server + HTTPS tunnel (`ngrok` / Cloudflare Tunnel) pointing `MPESA_CALLBACK_BASE_URL` to `/api/webhooks/mpesa/stk`.
   - Complete an end-to-end sandbox STK Push and verify confirmation UI + `mpesaReceiptNumber` persistence.

---

## 9. Implementation Breakdown

1. **Phase 1 — Schema & Domain Helpers**: Add `Booking` & `PaymentAttempt` to `prisma/schema.prisma`, run `db:push`, extend `src/lib/env.ts`, implement `phone.ts` + unit tests.
2. **Phase 2 — Availability & Atomic Holds**: Implement `src/modules/bookings/` (`queries.ts`, `holds.ts`, `locking.ts`) + concurrency & tenant-isolation integration tests.
3. **Phase 3 — Daraja Client & Webhook**: Implement `src/modules/payments/mpesa/` (`client.ts`, `webhook.ts`, `mock.ts`), `/api/webhooks/mpesa/stk`, `/api/bookings/[id]` (with STK Query fallback), and `/api/internal/cron/expire-holds`.
4. **Phase 4 — Booking UI (`/experiences/[slug]/book`)**: Replace placeholder page with session/quantity picker, guest form, live STK Push waiting/retry states, and confirmed booking receipt view; update `ExperiencePage` session cards to show `spotsRemaining`.
