import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTenant } from "@/lib/tenant-context";
import { parseCatalogParams } from "@/modules/marketplace/params";
import { listProductCategories } from "@/modules/products/queries";
import { ProductCatalog } from "@/components/products/product-catalog";

export const metadata: Metadata = {
  title: "Products",
  description: "Buy raw forest honey, merchandise, and local crafts from community producers.",
  alternates: { canonical: "/products" },
};

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ProductsPage({ searchParams }: { searchParams: SP }) {
  const tenant = await getTenant();
  if (!tenant.config.modules.products) notFound();

  const params = parseCatalogParams(await searchParams);
  const categories = await listProductCategories(tenant.id);
  const name = tenant.config.content.shortName ?? tenant.name;

  return (
    <>
      <section className="on-dark bg-[var(--brand)] text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-white/75">{name} Shop</p>
            <h1 className="font-display mt-2 text-4xl font-semibold leading-tight md:text-5xl">
              Forest honey, merch &amp; local crafts
            </h1>
            <p className="mt-3 max-w-xl text-white/85">
              Support community beekeepers, local artisans, and conservation projects with every purchase.
            </p>
          </div>
          <div className="shrink-0">
            <Link href="/products/sell" className="btn btn-accent">
              Sell your products
            </Link>
          </div>
        </div>
      </section>

      <ProductCatalog orgId={tenant.id} params={params} categories={categories} basePath="/products" anchor="products-catalog-heading" />
    </>
  );
}
