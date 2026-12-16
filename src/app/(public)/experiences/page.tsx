import type { Metadata } from "next";
import { getTenant } from "@/lib/tenant-context";
import { parseCatalogParams } from "@/modules/marketplace/params";
import { listCategories } from "@/modules/marketplace/queries";
import { Catalog } from "@/components/marketplace/catalog";

export const metadata: Metadata = { title: "Experiences", alternates: { canonical: "/experiences" } };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ExperiencesPage({ searchParams }: { searchParams: SP }) {
  const tenant = await getTenant();
  const params = parseCatalogParams(await searchParams);
  const categories = await listCategories(tenant.id);
  return <Catalog orgId={tenant.id} params={params} categories={categories} basePath="/experiences" />;
}
