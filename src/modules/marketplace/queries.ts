import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/client";
import type { CatalogParams } from "./params";

export const PAGE_SIZE = 12;

const cardSelect = {
  id: true,
  slug: true,
  title: true,
  durationMin: true,
  priceMinor: true,
  currency: true,
  featured: true,
  sortOrder: true,
  category: { select: { name: true, slug: true } },
  provider: { select: { displayName: true } },
  media: { select: { url: true, alt: true }, orderBy: { position: "asc" }, take: 1 },
} satisfies Prisma.ExperienceSelect;

export type ExperienceCardData = Prisma.ExperienceGetPayload<{ select: typeof cardSelect }>;

export type FeaturedExperienceData = ExperienceCardData & {
  sessions: Array<{ id: string; startsAt: Date }>;
};

/** Every public query is scoped to one organization and to published, non-deleted rows. */
const visible = (orgId: string): Prisma.ExperienceWhereInput => ({
  orgId,
  status: "PUBLISHED",
  deletedAt: null,
});

export function listFeatured(orgId: string, limit = 3): Promise<FeaturedExperienceData[]> {
  return prisma.experience.findMany({
    where: { ...visible(orgId), featured: true },
    select: {
      ...cardSelect,
      sessions: {
        where: { status: "SCHEDULED", startsAt: { gt: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 1,
        select: { id: true, startsAt: true },
      },
    },
    orderBy: { title: "asc" },
    take: limit,
  });
}

export async function listCatalog(orgId: string, p: CatalogParams) {
  const where: Prisma.ExperienceWhereInput = {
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
    prisma.experience.count({ where }),
    prisma.experience.findMany({
      where,
      select: cardSelect,
      orderBy: [{ featured: "desc" }, { sortOrder: "desc" }, { title: "asc" }],
      skip: (p.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  return { items, total, page: p.page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Only categories that currently have at least one published experience. */
export async function listCategories(orgId: string) {
  const rows = await prisma.experienceCategory.findMany({
    where: { orgId },
    orderBy: { name: "asc" },
    select: {
      slug: true,
      name: true,
      _count: { select: { experiences: { where: { status: "PUBLISHED", deletedAt: null } } } },
    },
  });
  return rows.filter((r) => r._count.experiences > 0).map(({ slug, name }) => ({ slug, name }));
}

export function getExperienceDetail(orgId: string, slug: string) {
  return prisma.experience.findFirst({
    where: { ...visible(orgId), slug },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      location: true,
      durationMin: true,
      priceMinor: true,
      currency: true,
      capacity: true,
      requirements: true,
      cancellationPolicy: true,
      category: { select: { name: true, slug: true } },
      provider: { select: { displayName: true, isCommunityOperated: true } },
      media: { select: { url: true, alt: true }, orderBy: { position: "asc" } },
      sessions: {
        where: { status: "SCHEDULED", startsAt: { gt: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 6,
        select: { id: true, startsAt: true, endsAt: true },
      },
    },
  });
}

export type ExperienceDetailData = NonNullable<Awaited<ReturnType<typeof getExperienceDetail>>>;
