"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Minus,
  Plus,
  RefreshCw,
  Smartphone,
  Users,
} from "lucide-react";
import { PRICING_UNIT_LABEL } from "@/lib/money";

export type BookableSessionOption = {
  id: string;
  dateLabel: string;
  timeLabel: string;
  spotsRemaining: number;
};

export type BookableExperienceSummary = {
  slug: string;
  title: string;
  categoryName: string;
  providerName: string;
  location: string | null;
  durationLabel: string;
  capacity: number;
  priceMinor: number;
  currency: string;
  sessions: BookableSessionOption[];
};

export type QuickServiceLink = {
  slug: string;
  title: string;
  categoryName: string;
};

type PaymentSnapshot = {
  id: string | null;
  status: string;
  checkoutRequestId: string | null;
  mpesaReceiptNumber?: string | null;
  resultDesc?: string | null;
  customerMessage?: string;
};

type ActiveBooking = {
  id: string;
  reference: string;
  accessToken: string;
  status: "HELD" | "CONFIRMED" | "EXPIRED" | "CANCELLED" | "MANUAL_REVIEW";
  quantity: number;
  totalMinor: number;
  currency: string;
  guestPhone: string;
  holdExpiresAt: string;
  payment: PaymentSnapshot | null;
};

function formatKes(minor: number, currency: string) {
  return new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(minor / 100);
}

function makeIdempotencyKey() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function BookingCheckout({
  experience,
  quickServices,
  initialSessionId,
  holdMinutes,
  mpesaMode,
}: {
  experience: BookableExperienceSummary;
  quickServices: QuickServiceLink[];
  initialSessionId?: string;
  holdMinutes: number;
  mpesaMode: "mock" | "sandbox" | "production";
}) {
  const [sessions, setSessions] = useState<BookableSessionOption[]>(experience.sessions);
  const firstOpen = useMemo(() => {
    const requested = initialSessionId
      ? sessions.find((s) => s.id === initialSessionId && s.spotsRemaining > 0)
      : undefined;
    return requested ?? sessions.find((s) => s.spotsRemaining > 0) ?? sessions[0];
  }, [initialSessionId, sessions]);

  const [selectedSessionId, setSelectedSessionId] = useState<string>(firstOpen?.id ?? "");
  const [quantity, setQuantity] = useState<number>(1);
  const [guestName, setGuestName] = useState<string>("");
  const [guestPhone, setGuestPhone] = useState<string>("");
  const [guestEmail, setGuestEmail] = useState<string>("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => makeIdempotencyKey());
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [activeBooking, setActiveBooking] = useState<ActiveBooking | null>(null);
  const [countdownText, setCountdownText] = useState<string>("");

  const selectedSession = sessions.find((s) => s.id === selectedSessionId) ?? firstOpen;
  const maxForSelected = Math.max(1, Math.min(experience.capacity, selectedSession?.spotsRemaining ?? experience.capacity));
  const clampedQuantity = Math.min(quantity, maxForSelected);
  const totalMinor = experience.priceMinor * clampedQuantity;
  const unitFormatted = formatKes(experience.priceMinor, experience.currency);
  const totalFormatted = formatKes(totalMinor, experience.currency);
  const allFull = sessions.every((s) => s.spotsRemaining === 0);

  const refreshAvailability = useCallback(async () => {
    try {
      const res = await fetch(`/api/experiences/${experience.slug}/availability`, { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { sessions?: Array<{ id: string; spotsRemaining: number }> };
      if (!data.sessions) return;
      const byId = new Map(data.sessions.map((s) => [s.id, s.spotsRemaining]));
      setSessions((prev) =>
        prev.map((s) => ({
          ...s,
          spotsRemaining: byId.get(s.id) ?? s.spotsRemaining,
        }))
      );
    } catch {
      // ignore transient refresh failure
    }
  }, [experience.slug]);

  const pollBooking = useCallback(async (bookingId: string, accessToken: string) => {
    try {
      const res = await fetch(`/api/bookings/${bookingId}?token=${encodeURIComponent(accessToken)}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        booking: {
          id: string;
          reference: string;
          status: ActiveBooking["status"];
          quantity: number;
          totalMinor: number;
          currency: string;
          guestPhone: string;
          holdExpiresAt: string;
          payments: Array<{
            id: string;
            status: string;
            checkoutRequestId: string | null;
            mpesaReceiptNumber: string | null;
            resultDesc: string | null;
          }>;
        };
      };
      const latest = data.booking.payments[0] ?? null;
      setActiveBooking((prev) => ({
        id: data.booking.id,
        reference: data.booking.reference,
        accessToken,
        status: data.booking.status,
        quantity: data.booking.quantity,
        totalMinor: data.booking.totalMinor,
        currency: data.booking.currency,
        guestPhone: data.booking.guestPhone,
        holdExpiresAt: data.booking.holdExpiresAt,
        payment: latest
          ? {
              id: latest.id,
              status: latest.status,
              checkoutRequestId: latest.checkoutRequestId,
              mpesaReceiptNumber: latest.mpesaReceiptNumber,
              resultDesc: latest.resultDesc,
              customerMessage: prev?.payment?.customerMessage,
            }
          : prev?.payment ?? null,
      }));
    } catch {
      // ignore transient poll error
    }
  }, []);

  useEffect(() => {
    if (!activeBooking || activeBooking.status !== "HELD") return;
    const timer = window.setInterval(() => {
      void pollBooking(activeBooking.id, activeBooking.accessToken);
    }, 3000);
    return () => window.clearInterval(timer);
  }, [activeBooking, pollBooking]);

  useEffect(() => {
    if (!activeBooking || activeBooking.status !== "HELD") {
      setCountdownText("");
      return;
    }
    const tick = () => {
      const diffSec = Math.max(0, Math.floor((new Date(activeBooking.holdExpiresAt).getTime() - Date.now()) / 1000));
      const mins = Math.floor(diffSec / 60);
      const secs = diffSec % 60;
      setCountdownText(`${mins}:${String(secs).padStart(2, "0")}`);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [activeBooking]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    if (!selectedSession || selectedSession.spotsRemaining <= 0) {
      setFormError("Please select a session with available spots.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: selectedSession.id,
          quantity: clampedQuantity,
          guestName,
          guestPhone,
          guestEmail,
          idempotencyKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Unable to create booking hold.");
        if (res.status === 409) {
          setIdempotencyKey(makeIdempotencyKey());
          await refreshAvailability();
        }
        return;
      }

      setActiveBooking({
        id: data.booking.id,
        reference: data.booking.reference,
        accessToken: data.booking.accessToken,
        status: data.booking.status,
        quantity: data.booking.quantity,
        totalMinor: data.booking.totalMinor,
        currency: data.booking.currency,
        guestPhone: data.booking.guestPhone,
        holdExpiresAt: data.booking.holdExpiresAt,
        payment: data.payment,
      });
    } catch {
      setFormError("Network error while reserving your seats. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRetryPayment() {
    if (!activeBooking) return;
    setBusyAction(true);
    setFormError(null);
    try {
      const res = await fetch(`/api/bookings/${activeBooking.id}/pay`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-booking-token": activeBooking.accessToken,
        },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Could not re-send M-PESA prompt.");
      } else {
        setActiveBooking((prev) => (prev ? { ...prev, payment: data.payment } : prev));
      }
    } finally {
      setBusyAction(false);
    }
  }

  async function handleMockOutcome(outcome: "success" | "cancel") {
    if (!activeBooking) return;
    setBusyAction(true);
    setFormError(null);
    try {
      const res = await fetch("/api/payments/mpesa/mock-complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: activeBooking.id,
          token: activeBooking.accessToken,
          outcome,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setFormError(data.error ?? "Mock settlement failed.");
      }
      await pollBooking(activeBooking.id, activeBooking.accessToken);
      await refreshAvailability();
    } finally {
      setBusyAction(false);
    }
  }

  async function handleCancelHold() {
    if (!activeBooking) return;
    setBusyAction(true);
    try {
      await fetch(`/api/bookings/${activeBooking.id}/cancel`, {
        method: "POST",
        headers: { "x-booking-token": activeBooking.accessToken },
      });
      setActiveBooking(null);
      setIdempotencyKey(makeIdempotencyKey());
      await refreshAvailability();
    } finally {
      setBusyAction(false);
    }
  }

  function resetToNewBooking() {
    setActiveBooking(null);
    setFormError(null);
    setIdempotencyKey(makeIdempotencyKey());
    void refreshAvailability();
  }

  return (
    <div className="space-y-8">
      {quickServices.length > 1 && (
        <nav aria-label="Switch featured service" className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tag mr-1 text-xs uppercase text-[var(--moss)]">
            4 Forest Services:
          </span>
          {quickServices.map((s) => {
            const active = s.slug === experience.slug;
            return (
              <Link
                key={s.slug}
                href={`/experiences/${s.slug}/book`}
                aria-current={active ? "page" : undefined}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "border-[var(--brand)] bg-[var(--brand)] text-white"
                    : "border-[var(--line)] bg-white text-[var(--ink)] hover:border-[var(--sage)]"
                }`}
              >
                {s.categoryName}
              </Link>
            );
          })}
        </nav>
      )}

      {activeBooking ? (
        <section className="rounded-2xl border border-[var(--line)] bg-white p-6 md:p-8">
          {activeBooking.status === "CONFIRMED" ? (
            <div>
              <div className="flex items-start gap-3">
                <CheckCircle2 aria-hidden className="mt-1 shrink-0 text-[var(--moss)]" size={30} />
                <div>
                  <span className="font-mono-tag inline-flex items-center gap-1.5 rounded-full bg-[var(--mist)] px-3 py-1 text-xs uppercase text-[var(--brand)]">
                    M-PESA Payment Confirmed
                  </span>
                  <h2 className="font-display mt-3 text-3xl font-semibold">Your forest booking is confirmed</h2>
                  <p className="mt-1 text-[var(--ink-soft)]">
                    Show reference <strong className="text-[var(--ink)]">{activeBooking.reference}</strong> at the
                    Oloolua Forest gate on arrival.
                  </p>
                </div>
              </div>

              <dl className="mt-6 grid gap-4 rounded-xl border border-[var(--line)] bg-[var(--mist)] p-5 sm:grid-cols-2">
                <div>
                  <dt className="font-mono-tag text-xs uppercase text-[var(--moss)]">Booking Reference</dt>
                  <dd className="mt-1 font-semibold">{activeBooking.reference}</dd>
                </div>
                <div>
                  <dt className="font-mono-tag text-xs uppercase text-[var(--moss)]">M-PESA Receipt</dt>
                  <dd className="mt-1 font-semibold">
                    {activeBooking.payment?.mpesaReceiptNumber ?? "Confirmed"}
                  </dd>
                </div>
                <div>
                  <dt className="font-mono-tag text-xs uppercase text-[var(--moss)]">Service &amp; Session</dt>
                  <dd className="mt-1 font-semibold">
                    {experience.title} ({selectedSession?.dateLabel} · {selectedSession?.timeLabel})
                  </dd>
                </div>
                <div>
                  <dt className="font-mono-tag text-xs uppercase text-[var(--moss)]">Guests &amp; Paid</dt>
                  <dd className="mt-1 font-semibold">
                    {activeBooking.quantity} {activeBooking.quantity === 1 ? "person" : "people"} ·{" "}
                    {formatKes(activeBooking.totalMinor, activeBooking.currency)}
                  </dd>
                </div>
              </dl>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/#featured-services" className="btn btn-accent">
                  Back to forest services
                </Link>
                <button type="button" onClick={resetToNewBooking} className="btn btn-sage">
                  Book another session
                </button>
              </div>
            </div>
          ) : activeBooking.status === "HELD" ? (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="font-mono-tag inline-flex items-center gap-2 rounded-full border border-[var(--cream)] bg-[var(--cream-soft)] px-3 py-1 text-xs uppercase text-[var(--burnt-orange)]">
                    <Loader2 aria-hidden size={14} className="animate-spin" />
                    Seats Held · {countdownText || `${holdMinutes}:00`} remaining
                  </span>
                  <h2 className="font-display mt-3 text-3xl font-semibold">Complete M-PESA payment</h2>
                  <p className="mt-1 text-[var(--ink-soft)]">
                    Booking <strong className="text-[var(--ink)]">{activeBooking.reference}</strong> for{" "}
                    <strong>{formatKes(activeBooking.totalMinor, activeBooking.currency)}</strong> sent to{" "}
                    <strong>{activeBooking.guestPhone}</strong>.
                  </p>
                </div>
              </div>

              {activeBooking.payment?.status === "FAILED" && (
                <div role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent)]/10 p-4 text-sm text-[var(--accent)]">
                  <AlertCircle aria-hidden size={18} className="mt-0.5 shrink-0" />
                  <span>
                    {activeBooking.payment.resultDesc ?? "The previous M-PESA prompt did not complete."} Your seats are
                    still held — you can retry the prompt below.
                  </span>
                </div>
              )}

              {formError && (
                <div role="alert" className="mt-4 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent)]/10 p-3 text-sm text-[var(--accent)]">
                  {formError}
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void pollBooking(activeBooking.id, activeBooking.accessToken)}
                  className="btn btn-sage"
                >
                  <RefreshCw aria-hidden size={16} />
                  Check payment status
                </button>
                <button type="button" disabled={busyAction} onClick={handleRetryPayment} className="btn btn-accent">
                  <Smartphone aria-hidden size={16} />
                  Resend M-PESA prompt
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={handleCancelHold}
                  className="btn border border-[var(--line)] bg-white text-[var(--ink-soft)] hover:text-[var(--ink)]"
                >
                  Cancel hold
                </button>
              </div>

              {mpesaMode === "mock" && activeBooking.payment?.status === "PENDING" && (
                <div className="mt-6 rounded-xl border border-dashed border-[var(--sage)] bg-[var(--mist)] p-4">
                  <p className="font-mono-tag text-xs uppercase text-[var(--moss)]">
                    Local Sandbox Mode (MPESA_ENV=mock)
                  </p>
                  <p className="mt-1 text-sm text-[var(--ink-soft)]">
                    Simulate Safaricom&apos;s Daraja callback to test confirmation and seat locking end-to-end:
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleMockOutcome("success")}
                      className="btn btn-accent text-sm"
                    >
                      Simulate M-PESA PIN Success
                    </button>
                    <button
                      type="button"
                      disabled={busyAction}
                      onClick={() => void handleMockOutcome("cancel")}
                      className="btn btn-sage text-sm"
                    >
                      Simulate User Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <h2 className="font-display text-2xl font-semibold">
                {activeBooking.status === "MANUAL_REVIEW"
                  ? "Payment received after hold expiry — under review"
                  : activeBooking.status === "EXPIRED"
                    ? "Your seat hold expired"
                    : "Booking hold cancelled"}
              </h2>
              <p className="mt-2 text-[var(--ink-soft)]">
                {activeBooking.status === "MANUAL_REVIEW"
                  ? `Reference ${activeBooking.reference}: your M-PESA payment arrived after the hold expired and the session filled up. Contact our Oloolua desk for immediate rescheduling or a refund.`
                  : "Those spots have been released back to the schedule. You can start a new booking below."}
              </p>
              <button type="button" onClick={resetToNewBooking} className="btn btn-accent mt-5">
                Start a new booking
              </button>
            </div>
          )}
        </section>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-8 md:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--mist)] px-3 py-1 text-xs font-semibold text-[var(--brand)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--burnt-orange)]" aria-hidden />
                  {experience.categoryName}
                </span>
                <span className="text-xs text-[var(--ink-soft)]">Hosted by {experience.providerName}</span>
              </div>
              <h1 className="font-display mt-3 text-3xl font-semibold">{experience.title}</h1>
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-[var(--ink-soft)]">
                <li className="inline-flex items-center gap-1.5">
                  <Clock aria-hidden size={16} /> {experience.durationLabel}
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Users aria-hidden size={16} /> Up to {experience.capacity} people per session
                </li>
                {experience.location && (
                  <li className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden size={16} /> {experience.location}
                  </li>
                )}
              </ul>
            </section>

            <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
              <h2 className="font-display text-xl font-semibold">1. Choose an upcoming session</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {sessions.map((session) => {
                  const full = session.spotsRemaining <= 0;
                  const selected = session.id === selectedSession?.id && !full;
                  return (
                    <label
                      key={session.id}
                      className={`flex items-start justify-between gap-3 rounded-xl border p-4 transition-colors ${
                        full
                          ? "cursor-not-allowed border-[var(--line)] bg-black/[0.03] opacity-60"
                          : selected
                            ? "cursor-pointer border-[var(--brand)] bg-[var(--mist)] ring-1 ring-[var(--brand)]"
                            : "cursor-pointer border-[var(--line)] bg-white hover:border-[var(--sage)]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <input
                          type="radio"
                          name="sessionId"
                          value={session.id}
                          disabled={full}
                          checked={selected}
                          onChange={() => setSelectedSessionId(session.id)}
                          className="mt-1 h-4 w-4 accent-[var(--accent)]"
                        />
                        <div className="text-sm">
                          <span className="flex items-center gap-1.5 font-semibold text-[var(--ink)]">
                            <Calendar aria-hidden size={14} className="text-[var(--moss)]" />
                            {session.dateLabel}
                          </span>
                          <span className="mt-0.5 block text-[var(--ink-soft)]">{session.timeLabel}</span>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[var(--brand)]">
                        {full ? "Full" : `${session.spotsRemaining} left`}
                      </span>
                    </label>
                  );
                })}
              </div>
            </section>

            <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
              <h2 className="font-display text-xl font-semibold">2. Group size &amp; visitor details</h2>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--line)] bg-[var(--mist)] p-4">
                <div>
                  <p className="font-semibold">Number of people</p>
                  <p className="text-sm text-[var(--ink-soft)]">
                    {unitFormatted} {PRICING_UNIT_LABEL} ({selectedSession?.spotsRemaining ?? experience.capacity} available)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease guests"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={clampedQuantity <= 1}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line)] bg-white text-[var(--brand)] disabled:opacity-40"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="font-display min-w-8 text-center text-xl font-semibold">{clampedQuantity}</span>
                  <button
                    type="button"
                    aria-label="Increase guests"
                    onClick={() => setQuantity((q) => Math.min(maxForSelected, q + 1))}
                    disabled={clampedQuantity >= maxForSelected || allFull}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--line)] bg-white text-[var(--brand)] disabled:opacity-40"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {formError && (
                <div role="alert" className="mt-4 rounded-lg border border-[var(--accent)]/30 bg-[var(--accent)]/10 p-3 text-sm text-[var(--accent)]">
                  {formError}
                </div>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="guestName" className="block text-sm font-semibold">
                    Full name
                  </label>
                  <input
                    id="guestName"
                    name="guestName"
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. Amina Wanjiku"
                    className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label htmlFor="guestPhone" className="block text-sm font-semibold">
                    M-PESA phone number
                  </label>
                  <input
                    id="guestPhone"
                    name="guestPhone"
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="0712 345 678"
                    className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3.5 py-2.5"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="guestEmail" className="block text-sm font-semibold">
                  Email for receipt (optional)
                </label>
                <input
                  id="guestEmail"
                  name="guestEmail"
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="amina@example.com"
                  className="mt-1 w-full rounded-lg border border-[var(--line)] bg-white px-3.5 py-2.5"
                />
              </div>
            </section>
          </div>

          <aside className="md:sticky md:top-24 md:self-start">
            <div className="rounded-2xl border border-[var(--line)] bg-white p-6 shadow-sm">
              <p className="font-mono-tag text-xs uppercase text-[var(--moss)]">Booking Summary</p>
              <h2 className="font-display mt-1 text-xl font-semibold">{experience.title}</h2>

              <dl className="mt-4 space-y-3 border-t border-[var(--line)] pt-4 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--ink-soft)]">Session</dt>
                  <dd className="text-right font-medium">{selectedSession?.dateLabel ?? "Select a session"}</dd>
                </div>
                {selectedSession && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-[var(--ink-soft)]">Time</dt>
                    <dd className="text-right font-medium">{selectedSession.timeLabel}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-[var(--ink-soft)]">
                    {unitFormatted} &times; {clampedQuantity}
                  </dt>
                  <dd className="font-semibold">{totalFormatted}</dd>
                </div>
                <div className="flex items-baseline justify-between border-t border-[var(--line)] pt-3">
                  <dt className="font-semibold">Total</dt>
                  <dd className="font-display text-2xl font-semibold text-[var(--brand)]">{totalFormatted}</dd>
                </div>
              </dl>

              <button type="submit" disabled={submitting || allFull} className="btn btn-accent mt-5 w-full">
                <Smartphone aria-hidden size={18} />
                {submitting ? "Reserving seats..." : allFull ? "Sessions full" : "Reserve & pay with M-PESA"}
              </button>

              <p className="mt-3 text-xs text-[var(--ink-soft)]">
                Your seats are locked for {holdMinutes} minutes while you confirm the M-PESA prompt on your phone.
              </p>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
