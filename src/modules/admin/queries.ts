import { prisma } from "@/lib/db/client";

/** All experiences for one org, ordered by sortOrder desc then title. Includes all statuses. */
export async function listAllExperiences(orgId: string) {
  return prisma.experience.findMany({
    where: { orgId, deletedAt: null },
    orderBy: [{ sortOrder: "desc" }, { featured: "desc" }, { title: "asc" }],
    select: {
      id: true,
      slug: true,
      title: true,
      status: true,
      featured: true,
      sortOrder: true,
      priceMinor: true,
      currency: true,
      capacity: true,
      durationMin: true,
      category: { select: { name: true } },
      provider: { select: { displayName: true } },
      _count: { select: { sessions: true, bookings: true } },
    },
  });
}

export type AdminExperienceRow = Awaited<ReturnType<typeof listAllExperiences>>[number];

/** Patch featured, status, or sortOrder for a single experience. */
export async function patchExperience(
  orgId: string,
  id: string,
  data: Partial<{ featured: boolean; status: "DRAFT" | "PUBLISHED" | "ARCHIVED"; sortOrder: number }>
) {
  return prisma.experience.updateMany({
    where: { id, orgId, deletedAt: null },
    data,
  });
}

/**
 * Reorders all experiences for an org in one transaction.
 * `orderedIds` is the full desired order, top-to-bottom.
 * Each item gets sortOrder = (total - position), so position 0 → highest number.
 */
export async function reorderExperiences(orgId: string, orderedIds: string[]) {
  const total = orderedIds.length;
  await prisma.$transaction(
    orderedIds.map((id, idx) =>
      prisma.experience.updateMany({
        where: { id, orgId, deletedAt: null },
        data: { sortOrder: total - idx },
      })
    )
  );
}
