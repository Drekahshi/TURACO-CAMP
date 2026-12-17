import Link from "next/link";
import { ArrowRight, Calendar, Clock } from "lucide-react";
import { formatMoney, PRICING_UNIT_LABEL } from "@/lib/money";
import { formatDuration, formatSessionDate } from "@/modules/marketplace/format";
import type { FeaturedExperienceData } from "@/modules/marketplace/queries";
import { coverStyle } from "./cover";

export function FeaturedExperiences({ items }: { items: FeaturedExperienceData[] }) {
  if (items.length === 0) return null;
  return (
    <section
      id="featured-services"
      aria-labelledby="featured-heading"
      className="mx-auto -mt-28 max-w-6xl px-4 md:-mt-36"
    >
      <div className="relative mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono-tag text-xs uppercase text-[var(--cream)]">
            Bookable Ecotourism Services
          </p>
          <h2
            id="featured-heading"
            className="font-display mt-1 text-2xl font-semibold text-white md:text-3xl"
          >
            Step into the forest. Choose your adventure.
          </h2>
        </div>
        <Link
          href="/#experiences"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--cream)] hover:text-white"
        >
          See all activities <ArrowRight aria-hidden size={16} />
        </Link>
      </div>

      <ul className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((e) => {
          const price = formatMoney(e.priceMinor, e.currency);
          const cover = e.media[0];
          const nextSession = e.sessions[0];
          const bookable = price !== null;
          return (
            <li
              key={e.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-lg shadow-[#133826]/10 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--sage)] hover:shadow-xl"
            >
              <Link href={`/experiences/${e.slug}`} className="block overflow-hidden">
                <div
                  className="relative aspect-[4/3] overflow-hidden"
                  style={cover ? undefined : coverStyle(e.slug)}
                >
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover.url}
                      alt={cover.alt ?? ""}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                    />
                  )}
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--cream)]/70 bg-[var(--cream-soft)]/95 px-3 py-1 text-xs font-semibold text-[var(--brand)] shadow-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--burnt-orange)]" aria-hidden />
                    {e.category.name}
                  </span>
                </div>
              </Link>

              <div className="flex flex-1 flex-col gap-2 p-4">
                <Link href={`/experiences/${e.slug}`} className="hover:underline">
                  <h3 className="font-display text-xl font-semibold leading-snug text-[var(--ink)]">
                    {e.title}
                  </h3>
                </Link>
                <p className="text-xs text-[var(--ink-soft)]">Led by {e.provider.displayName}</p>

                {nextSession && (
                  <Link
                    href={`/experiences/${e.slug}/book?session=${nextSession.id}`}
                    className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-lg bg-[var(--mist)] px-2.5 py-1 text-xs font-medium text-[var(--brand)] hover:bg-[var(--sage-soft)]"
                  >
                    <Calendar aria-hidden size={12} className="text-[var(--moss)]" />
                    Next: {formatSessionDate(nextSession.startsAt)}
                  </Link>
                )}

                <div className="mt-auto flex items-baseline justify-between pt-3">
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-soft)]">
                    <Clock aria-hidden size={14} />
                    {formatDuration(e.durationMin)}
                  </span>
                  {price ? (
                    <span className="text-right">
                      <span className="font-display text-lg font-semibold text-[var(--brand)]">
                        {price}
                      </span>{" "}
                      <span className="text-[11px] text-[var(--ink-soft)]">{PRICING_UNIT_LABEL}</span>
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-[var(--ink-soft)]">Pricing coming</span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 border-t border-[var(--line)] bg-[var(--cream-soft)]/55 p-3">
                <Link href={`/experiences/${e.slug}`} className="btn btn-sage min-h-10 px-3 text-sm">
                  Details
                </Link>
                {bookable ? (
                  <Link
                    href={
                      nextSession
                        ? `/experiences/${e.slug}/book?session=${nextSession.id}`
                        : `/experiences/${e.slug}/book`
                    }
                    className="btn btn-accent min-h-10 px-3 text-sm"
                  >
                    Book now
                  </Link>
                ) : (
                  <span className="btn btn-accent min-h-10 px-3 text-sm opacity-55" aria-disabled="true">
                    Coming soon
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
