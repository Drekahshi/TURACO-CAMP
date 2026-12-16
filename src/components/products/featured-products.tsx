import Link from "next/link";
import type { ProductCardData } from "@/modules/products/queries";
import { ProductCard } from "./product-card";

export function FeaturedProducts({ items }: { items: ProductCardData[] }) {
  if (items.length === 0) return null;
  return (
    <section
      id="products"
      aria-labelledby="featured-products-heading"
      className="mt-20 border-y border-[var(--line)] bg-[var(--cream-soft)]/65 py-16"
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-tag text-xs uppercase text-[var(--burnt-orange)]">Community Marketplace</p>
            <h2 id="featured-products-heading" className="font-display mt-1 text-3xl font-semibold">
              From the forest shop
            </h2>
            <p className="mt-1 text-[var(--ink-soft)]">
              Raw honey, merchandise, and crafts made by local producers and community collectives.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/products" className="btn btn-sage">
              Browse all products
            </Link>
            <Link href="/products/sell" className="btn btn-accent">
              Sell a product
            </Link>
          </div>
        </div>
        <ul className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <li key={p.id}>
              <ProductCard product={p} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
