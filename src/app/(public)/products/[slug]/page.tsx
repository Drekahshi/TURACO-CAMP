import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, PackageCheck } from "lucide-react";
import { getTenant } from "@/lib/tenant-context";
import { formatMoney } from "@/lib/money";
import { getProductDetail } from "@/modules/products/queries";
import { coverStyle } from "@/components/marketplace/cover";

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenant();
  if (!tenant.config.modules.products) return {};
  const p = await getProductDetail(tenant.id, slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.description.slice(0, 155),
    alternates: { canonical: `/products/${p.slug}` },
  };
}

export default async function ProductDetailPage({ params }: P) {
  const { slug } = await params;
  const tenant = await getTenant();
  if (!tenant.config.modules.products) notFound();

  const p = await getProductDetail(tenant.id, slug);
  if (!p) notFound();

  const price = formatMoney(p.priceMinor, p.currency);
  const inStock = p.stockQty > 0;
  const purchasable = price !== null && inStock;
  const [hero, ...rest] = p.media;

  const cta = purchasable ? (
    <div>
      <Link href="/#contact" className="btn btn-accent w-full">
        Order / reserve for pickup
      </Link>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">
        Online M-PESA checkout for shop items is coming in Milestone 2; reserve via our visitor desk or contact details.
      </p>
    </div>
  ) : (
    <div>
      <span className="btn btn-accent w-full" aria-disabled="true">
        {!price ? "Price to be confirmed" : "Currently out of stock"}
      </span>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">
        {!price ? "The price for this item has not been confirmed yet." : "This item is being restocked by the producer."}
      </p>
    </div>
  );

  return (
    <article className="mx-auto max-w-6xl px-4 pb-28 pt-8 md:pb-10">
      <nav aria-label="Breadcrumb" className="text-sm text-[var(--ink-soft)]">
        <Link href="/products" className="underline">
          Products
        </Link>{" "}
        / {p.title}
      </nav>

      <div className="mt-4 grid gap-10 md:grid-cols-[1fr_340px]">
        <div>
          <div className="aspect-[16/9] overflow-hidden rounded-2xl" style={hero ? undefined : coverStyle(p.slug)}>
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

          <p className="mt-8 text-sm font-semibold text-[var(--moss)]">{p.category.name}</p>
          <h1 className="font-display mt-1 text-4xl font-semibold leading-tight">{p.title}</h1>
          <p className="mt-2 text-[var(--ink-soft)]">
            Sold by {p.provider.displayName}
            {p.provider.isCommunityOperated ? ", a community-operated producer" : ""}
          </p>

          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[var(--ink-soft)]">
            <li className="inline-flex items-center gap-2">
              <PackageCheck aria-hidden size={18} />
              {inStock ? `${p.stockQty} units available` : "Out of stock"}
            </li>
            {p.pickupLocation && (
              <li className="inline-flex items-center gap-2">
                <MapPin aria-hidden size={18} /> Pickup: {p.pickupLocation}
              </li>
            )}
          </ul>

          <section className="mt-8 max-w-prose">
            <h2 className="font-display text-2xl font-semibold">About this product</h2>
            <p className="mt-2 whitespace-pre-line">{p.description}</p>
          </section>
        </div>

        <aside className="md:sticky md:top-24 md:self-start">
          <div className="rounded-2xl border border-[var(--line)] bg-white p-5">
            {price ? (
              <p>
                <span className="font-display text-3xl font-semibold">{price}</span>{" "}
                <span className="text-sm text-[var(--ink-soft)]">{p.unitLabel}</span>
              </p>
            ) : (
              <p className="font-display text-xl">Price to be confirmed</p>
            )}
            <div className="mt-4 hidden md:block">{cta}</div>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-white p-3 md:hidden">{cta}</div>
    </article>
  );
}
