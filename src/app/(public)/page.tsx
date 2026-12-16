import type { Metadata } from "next";
import { getTenant } from "@/lib/tenant-context";
import { parseCatalogParams } from "@/modules/marketplace/params";
import { listCategories, listFeatured } from "@/modules/marketplace/queries";
import { listFeaturedProducts } from "@/modules/products/queries";
import { Hero } from "@/components/marketplace/hero";
import { FeaturedExperiences } from "@/components/marketplace/featured-experiences";
import { Catalog } from "@/components/marketplace/catalog";
import { FeaturedProducts } from "@/components/products/featured-products";
import { AboutSection, ContactSection, StoriesPreview } from "@/components/marketplace/info-sections";

export const metadata: Metadata = { alternates: { canonical: "/" } };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function HomePage({ searchParams }: { searchParams: SP }) {
  const tenant = await getTenant();
  const params = parseCatalogParams(await searchParams);
  const [categories, featured, featuredProducts] = await Promise.all([
    listCategories(tenant.id),
    listFeatured(tenant.id, 4),
    tenant.config.modules.products ? listFeaturedProducts(tenant.id, 3) : Promise.resolve([]),
  ]);
  const showFeatured = !params.q && !params.category && params.page === 1;
  const { content } = tenant.config;

  return (
    <>
      <Hero
        title={content.heroTitle ?? `Book your day with ${content.shortName ?? tenant.name}`}
        subtitle={content.heroSubtitle ?? "Choose an experience, pick a session and pay online before you arrive."}
        categories={categories}
      />
      {showFeatured && <FeaturedExperiences items={featured} />}
      <Catalog orgId={tenant.id} params={params} categories={categories} basePath="/" anchor="experiences" />
      {tenant.config.modules.products && <FeaturedProducts items={featuredProducts} />}
      {tenant.config.modules.publishing && <StoriesPreview />}
      <AboutSection tenant={tenant} />
      <ContactSection tenant={tenant} />
    </>
  );
}
