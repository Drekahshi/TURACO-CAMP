import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { env } from "@/lib/env";
import { prisma } from "@/lib/db/client";
import { getTenant } from "@/lib/tenant-context";
import { getReservedSeatsBySession } from "@/modules/bookings/queries";
import { formatDuration, formatSessionDate, formatSessionTime } from "@/modules/marketplace/format";
import { getExperienceDetail, listFeatured } from "@/modules/marketplace/queries";
import { BookingCheckout } from "@/components/booking/booking-checkout";

type P = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ session?: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenant();
  const e = await getExperienceDetail(tenant.id, slug);
  if (!e) return { title: "Book Experience" };
  return {
    title: `Book ${e.title}`,
    alternates: { canonical: `/experiences/${e.slug}/book` },
  };
}

export default async function BookPage({ params, searchParams }: P) {
  const [{ slug }, { session: requestedSessionId }] = await Promise.all([params, searchParams]);
  const tenant = await getTenant();
  const [e, featured] = await Promise.all([
    getExperienceDetail(tenant.id, slug),
    listFeatured(tenant.id, 4),
  ]);
  if (!e) notFound();

  const quickServices = featured.map((item) => ({
    slug: item.slug,
    title: item.title,
    categoryName: item.category.name,
  }));

  if (!tenant.config.modules.bookings || e.priceMinor === null || e.sessions.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <h1 className="font-display text-3xl font-semibold">Not open for online booking yet</h1>
        <p className="mt-3 text-[var(--ink-soft)]">
          {!tenant.config.modules.bookings
            ? "Online booking is currently disabled for this organization."
            : e.priceMinor === null
              ? "The price for this experience has not been confirmed yet."
              : "There are no upcoming sessions scheduled for this experience."}
        </p>
        <Link href={`/experiences/${slug}`} className="btn btn-accent mt-6">
          Back to the experience
        </Link>
      </div>
    );
  }

  const reserved = await getReservedSeatsBySession(
    prisma,
    e.sessions.map((s) => s.id)
  );

  // e.priceMinor is guaranteed non-null by the guard above; narrow the type explicitly.
  const priceMinor: number = e.priceMinor;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="mb-6 text-sm text-[var(--ink-soft)]">
        <Link href="/" className="underline">
          Home
        </Link>{" "}
        /{" "}
        <Link href={`/experiences/${e.slug}`} className="underline">
          {e.title}
        </Link>{" "}
        / Book
      </nav>

      <BookingCheckout
        experience={{
          slug: e.slug,
          title: e.title,
          categoryName: e.category.name,
          providerName: e.provider.displayName,
          location: e.location,
          durationLabel: formatDuration(e.durationMin),
          capacity: e.capacity,
          priceMinor: priceMinor,
          currency: e.currency,
          sessions: e.sessions.map((s) => ({
            id: s.id,
            dateLabel: formatSessionDate(s.startsAt),
            timeLabel: formatSessionTime(s.startsAt, s.endsAt),
            spotsRemaining: Math.max(0, e.capacity - (reserved.get(s.id) ?? 0)),
          })),
        }}
        quickServices={quickServices}
        initialSessionId={requestedSessionId}
        holdMinutes={tenant.config.booking.holdMinutes ?? 15}
        mpesaMode={env.MPESA_ENV}
      />
    </div>
  );
}
