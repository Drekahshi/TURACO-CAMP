import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import type { CatalogParams } from "@/modules/marketplace/params";

export const PAGE_SIZE = 12;

const cardSelect = {
  id: true,
  slug: true,
  title: true,
  unitLabel: true,
  priceMinor: true,
  currency: true,
  stockQty: true,
  featured: true,
  category: { select: { name: true, slug: true } },
  provider: { select: { displayName: true } },
  media: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 1 },
} satisfies Prisma.ProductSelect;

export type ProductCardData = Prisma.ProductGetPayload<{ select: typeof cardSelect }>;

/** Every public query is scoped to one organization and to published, non-deleted rows. */
const visible = (orgId: string): Prisma.ProductWhereInput => ({
  orgId,
  status: "PUBLISHED",
  deletedAt: null,
});

export function listFeaturedProducts(orgId: string, limit = 3): Promise<ProductCardData[]> {
  return prisma.product.findMany({
    where: { ...visible(orgId), featured: true },
    select: cardSelect,
    orderBy: { title: "asc" },
    take: limit,
  });
}

export async function listProductCatalog(orgId: string, p: CatalogParams) {
  const where: Prisma.ProductWhereInput = {
    ...visible(orgId),
    ...(p.category ? { category: { slug: p.category } } : {}),
    ...(p.q
      ? {
          OR: [
            { title: { contains: p.q, ...(process.env.DATABASE_URL?.startsWith("postgresql") ? { mode: "insensitive" as const } : {}) } },
            { description: { contains: p.q, ...(process.env.DATABASE_URL?.startsWith("postgresql") ? { mode: "insensitive" as const } : {}) } },
          ],
        }
      : {}),
  };
  const [total, items] = await prisma.$transaction([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      select: cardSelect,
      orderBy: [{ featured: "desc" }, { title: "asc" }],
      skip: (p.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return { items, total, page: p.page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Only categories that currently have at least one published product. */
export async function listProductCategories(orgId: string) {
  const rows = await prisma.productCategory.findMany({
    where: { orgId },
    orderBy: { name: "asc" },
    select: {
      slug: true,
      name: true,
      _count: { select: { products: { where: { status: "PUBLISHED", deletedAt: null } } } },
    },
  });
  return rows.filter((r) => r._count.products > 0).map(({ slug, name }) => ({ slug, name }));
}

/** All configured product categories for an org (used in the seller submission form). */
export function listAllProductCategories(orgId: string) {
  return prisma.productCategory.findMany({
    where: { orgId },
    orderBy: { name: "asc" },
    select: { slug: true, name: true },
  });
}

export function getProductDetail(orgId: string, slug: string) {
  return prisma.product.findFirst({
    where: { ...visible(orgId), slug },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      unitLabel: true,
      priceMinor: true,
      currency: true,
      stockQty: true,
      pickupLocation: true,
      category: { select: { name: true, slug: true } },
      provider: { select: { displayName: true, isCommunityOperated: true } },
      media: { select: { url: true, alt: true }, orderBy: { position: "asc" } },
    },
  });
}

export type ProductDetailData = NonNullable<Awaited<ReturnType<typeof getProductDetail>>>;
