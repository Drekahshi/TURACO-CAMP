import Link from "next/link";
import { Clock } from "lucide-react";
import { formatMoney, PRICING_UNIT_LABEL } from "@/lib/money";
import { formatDuration } from "@/modules/marketplace/format";
import type { ExperienceCardData } from "@/modules/marketplace/queries";
import { coverStyle } from "./cover";

export function ExperienceCard({ experience: e }: { experience: ExperienceCardData }) {
  const price = formatMoney(e.priceMinor, e.currency);
  const cover = e.media[0];
  return (
    <article className="group overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--sage)] hover:shadow-md">
      <Link href={`/experiences/${e.slug}`} className="flex h-full flex-col">
        <div className="relative aspect-[4/3] overflow-hidden" style={cover ? undefined : coverStyle(e.slug)}>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover.url} alt={cover.alt ?? ""} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          )}
          <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[var(--mist)]/95 px-3 py-1 text-xs font-semibold text-[var(--brand)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
            {e.category.name}
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <h3 className="font-display text-xl font-semibold leading-snug">{e.title}</h3>
          <p className="text-sm text-[var(--ink-soft)]">With {e.provider.displayName}</p>
          <div className="mt-auto flex items-end justify-between pt-3">
            <span className="inline-flex items-center gap-1.5 text-sm text-[var(--ink-soft)]">
              <Clock aria-hidden size={16} />
              {formatDuration(e.durationMin)}
            </span>
            {price ? (
              <span className="text-right">
                <span className="font-display text-lg font-semibold">{price}</span>{" "}
                <span className="text-xs text-[var(--ink-soft)]">{PRICING_UNIT_LABEL}</span>
              </span>
            ) : (
              <span className="text-sm font-medium text-[var(--ink-soft)]">Price to be confirmed</span>
            )}
          </div>
        </div>
      </Link>
    </article>
  );
}
