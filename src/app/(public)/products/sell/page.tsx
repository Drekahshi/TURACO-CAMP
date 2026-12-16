import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTenant } from "@/lib/tenant-context";
import { listAllProductCategories } from "@/modules/products/queries";
import { SellProductForm } from "@/components/products/sell-product-form";

export const metadata: Metadata = {
  title: "Sell a Product",
  description: "Submit honey, merchandise, or crafts to sell through the Turaco community shop.",
  alternates: { canonical: "/products/sell" },
};

export default async function SellProductPage() {
  const tenant = await getTenant();
  if (!tenant.config.modules.products) notFound();

  const categories = await listAllProductCategories(tenant.id);
  const name = tenant.config.content.shortName ?? tenant.name;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <nav aria-label="Breadcrumb" className="text-sm text-[var(--ink-soft)]">
        <Link href="/products" className="underline">
          Products
        </Link>{" "}
        / Sell a product
      </nav>

      <h1 className="font-display mt-4 text-4xl font-semibold">Sell your products on {name}</h1>
      <p className="mt-2 max-w-prose text-[var(--ink-soft)]">
        Local beekeepers, artisans, and collectives can submit forest honey, branded merchandise, and handmade items for
        listing. Submissions are saved as drafts and reviewed before appearing on the storefront.
      </p>

      <div className="mt-8">
        <SellProductForm categories={categories} currency={tenant.config.booking.currency} />
      </div>
    </div>
  );
}
