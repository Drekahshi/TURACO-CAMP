import Link from "next/link";
import { PackageCheck } from "lucide-react";
import { formatMoney } from "@/lib/money";
import type { ProductCardData } from "@/modules/products/queries";
import { coverStyle } from "@/components/marketplace/cover";

export function ProductCard({ product: p }: { product: ProductCardData }) {
  const price = formatMoney(p.priceMinor, p.currency);
  const cover = p.media[0];
  return (
    <article className="group overflow-hidden rounded-2xl border border-[var(--line)] bg-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--sage)] hover:shadow-md">
      <Link href={`/products/${p.slug}`} className="flex h-full flex-col">
        <div className="relative aspect-[4/3] overflow-hidden" style={cover ? undefined : coverStyle(p.slug)}>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover.url} alt={cover.alt ?? ""} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" />
          )}
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[var(--brand)]">
            {p.category.name}
          </span>
          {p.stockQty === 0 && (
            <span className="absolute right-3 top-3 rounded-full bg-[var(--ink)]/85 px-3 py-1 text-xs font-semibold text-white">
              Out of stock
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2 p-4">
          <h3 className="font-display text-xl font-semibold leading-snug">{p.title}</h3>
          <p className="text-sm text-[var(--ink-soft)]">By {p.provider.displayName}</p>
          <div className="mt-auto flex items-end justify-between pt-3">
            <span className="inline-flex items-center gap-1.5 text-sm text-[var(--ink-soft)]">
              <PackageCheck aria-hidden size={16} />
              {p.stockQty > 0 ? `${p.stockQty} available` : "Restocking soon"}
            </span>
            {price ? (
              <span className="text-right">
                <span className="font-display text-lg font-semibold">{price}</span>{" "}
                <span className="text-xs text-[var(--ink-soft)]">{p.unitLabel}</span>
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
