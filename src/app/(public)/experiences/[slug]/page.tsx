import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Backpack, Clock, Compass, MapPin, ShieldCheck, Users } from "lucide-react";
import { getTenant } from "@/lib/tenant-context";
import { formatMoney, PRICING_UNIT_LABEL } from "@/lib/money";
import { prisma } from "@/lib/db/client";
import { getReservedSeatsBySession } from "@/modules/bookings/queries";
import { formatDuration, formatSessionDate, formatSessionTime } from "@/modules/marketplace/format";
import { getExperienceDetail } from "@/modules/marketplace/queries";
import { coverStyle } from "@/components/marketplace/cover";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenant();
  const e = await getExperienceDetail(tenant.id, slug);
  if (!e) return {};
  return {
    title: e.title,
    description: e.description.slice(0, 155),
    alternates: { canonical: `/experiences/${e.slug}` },
  };
}

export default async function ExperiencePage({ params }: P) {
  const { slug } = await params;
  const tenant = await getTenant();
  const e = await getExperienceDetail(tenant.id, slug);
  if (!e) notFound();

  const reserved = await getReservedSeatsBySession(
    prisma,
    e.sessions.map((s) => s.id)
  );
  const sessionsWithSpots = e.sessions.map((s) => ({
    ...s,
    spotsRemaining: Math.max(0, e.capacity - (reserved.get(s.id) ?? 0)),
  }));
  const hasOpenSpots = sessionsWithSpots.some((s) => s.spotsRemaining > 0);

  const price = formatMoney(e.priceMinor, e.currency);
  const reason = !tenant.config.modules.bookings
    ? "Online booking is currently disabled."
    : !price
      ? "The price for this experience has not been confirmed yet."
      : e.sessions.length === 0
        ? "There are no upcoming sessions."
        : !hasOpenSpots
          ? "All upcoming sessions are currently full."
          : null;
  const bookable = reason === null;
  const [hero, ...rest] = e.media;

  const cta = bookable ? (
    <Link href={`/experiences/${e.slug}/book`} className="btn btn-accent w-full">
      Book this experience
    </Link>
  ) : (
    <div>
      <span className="btn btn-accent w-full" aria-disabled="true">
        Not open for booking
      </span>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">{reason}</p>
    </div>
  );

  return (
    <article className="mx-auto max-w-6xl px-4 pb-28 pt-8 md:pb-10">
      <nav aria-label="Breadcrumb" className="text-sm text-[var(--ink-soft)]">
        <Link href="/#experiences" className="underline">
          Experiences
        </Link>{" "}
        / {e.title}
      </nav>

      <div className="mt-4 grid gap-10 md:grid-cols-[1fr_340px]">
        <div>
          <div className="aspect-[16/9] overflow-hidden rounded-2xl" style={hero ? undefined : coverStyle(e.slug)}>
            {hero && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={hero.url} alt={hero.alt ?? ""} className="h-full w-full object-cover" />
            )}
          </div>
          {rest.length > 0 && (
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {rest.slice(0, 3).map((m) => (
                <li key={m.url} className="aspect-[4/3] overflow-hidden rounded-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.alt ?? ""} loading="lazy" className="h-full w-full object-cover" />
                </li>
              ))}
            </ul>
          )}

          <p className="mt-8 text-sm font-semibold text-[var(--moss)]">{e.category.name}</p>
          <h1 className="font-display mt-1 text-4xl font-semibold leading-tight">{e.title}</h1>
          <p className="mt-2 text-[var(--ink-soft)]">
            Hosted by {e.provider.displayName}
            {e.provider.isCommunityOperated ? ", a community-operated activity" : ""}
          </p>

          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[var(--ink-soft)]">
            <li className="inline-flex items-center gap-2">
              <Clock aria-hidden size={18} /> {formatDuration(e.durationMin)}
            </li>
            <li className="inline-flex items-center gap-2">
              <Users aria-hidden size={18} /> Up to {e.capacity} people per session
            </li>
            {e.location && (
              <li className="inline-flex items-center gap-2">
                <MapPin aria-hidden size={18} /> {e.location}
              </li>
            )}
          </ul>

          <div className="mt-8 grid gap-4">
            <section className="rounded-2xl border border-[var(--line)] bg-white p-6">
              <h2 className="font-display flex items-center gap-2 text-2xl font-semibold">
                <Compass aria-hidden size={20} className="text-[var(--moss)]" />
                About this experience
              </h2>
              <p className="mt-2 max-w-prose whitespace-pre-line text-[var(--ink-soft)]">{e.description}</p>
            </section>
            <section className="rounded-2xl border border-[#c7d3e3] bg-[var(--cobalt-soft)]/70 p-6">
              <h2 className="font-display flex items-center gap-2 text-2xl font-semibold">
                <Backpack aria-hidden size={20} className="text-[var(--cobalt)]" />
                What to bring and know
              </h2>
              <p className="mt-2 max-w-prose whitespace-pre-line text-[var(--ink-soft)]">
                {e.requirements ?? "Requirements will be confirmed by the organizer."}
              </p>
            </section>
            <section className="rounded-2xl border border-[var(--cream)] bg-[var(--cream-soft)] p-6">
              <h2 className="font-display flex items-center gap-2 text-2xl font-semibold">
                <ShieldCheck aria-hidden size={20} className="text-[var(--burnt-orange)]" />
                Cancellation and weather
              </h2>
              <p className="mt-2 max-w-prose whitespace-pre-line text-[var(--ink-soft)]">
                {e.cancellationPolicy ?? "The cancellation policy will be confirmed by the organizer."}
              </p>
            </section>
          </div>
        </div>

        <aside className="md:sticky md:top-24 md:self-start">
          <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
            {price ? (
              <p>
                <span className="font-display text-3xl font-semibold">{price}</span>{" "}
                <span className="text-sm text-[var(--ink-soft)]">{PRICING_UNIT_LABEL}</span>
              </p>
            ) : (
              <p className="font-display text-xl">Price to be confirmed</p>
            )}
            <div className="mt-4 hidden md:block">{cta}</div>

            <h2 className="font-display mt-6 text-lg font-semibold">Upcoming sessions</h2>
            {sessionsWithSpots.length === 0 ? (
              <p className="mt-2 text-sm text-[var(--ink-soft)]">No sessions are scheduled yet.</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {sessionsWithSpots.map((s) => {
                  const canPick = bookable && s.spotsRemaining > 0;
                  const inner = (
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div>
                        <span className="font-semibold text-[var(--ink)]">{formatSessionDate(s.startsAt)}</span>
                        <span className="block text-[var(--ink-soft)]">{formatSessionTime(s.startsAt, s.endsAt)}</span>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          s.spotsRemaining > 0
                            ? "bg-[var(--mist)] text-[var(--brand)]"
                            : "bg-black/5 text-[var(--ink-soft)]"
                        }`}
                      >
                        {s.spotsRemaining > 0 ? `${s.spotsRemaining} left` : "Full"}
                        {canPick && <ArrowRight aria-hidden size={12} />}
                      </span>
                    </div>
                  );

                  return (
                    <li key={s.id}>
                      {canPick ? (
                        <Link
                          href={`/experiences/${e.slug}/book?session=${s.id}`}
                          className="block rounded-xl border border-[var(--line)] bg-white px-3 py-2.5 transition-colors hover:border-[var(--brand)] hover:bg-[var(--mist)]"
                        >
                          {inner}
                        </Link>
                      ) : (
                        <div className="rounded-xl border border-[var(--line)]/60 bg-black/[0.02] px-3 py-2.5 opacity-70">
                          {inner}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-white p-3 md:hidden">{cta}</div>
    </article>
  );
}
