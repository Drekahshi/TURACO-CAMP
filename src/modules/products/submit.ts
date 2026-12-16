import { z } from "zod";
import { prisma } from "@/lib/db/client";

export const productSubmissionSchema = z.object({
  title: z.string().trim().min(3, "Product name must be at least 3 characters").max(80),
  categorySlug: z.string().trim().regex(/^[a-z0-9-]{1,60}$/, "Select a valid category"),
  sellerName: z.string().trim().min(2, "Seller or group name is required").max(80),
  sellerPhone: z
    .string()
    .trim()
    .regex(/^[+\d\s()-]{7,20}$/, "Enter a valid phone number"),
  sellerEmail: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("").transform(() => undefined)),
  isCommunityOperated: z.boolean().default(true),
  unitLabel: z.string().trim().min(2, "Unit label is required (e.g. 500g jar)").max(40),
  priceKes: z.coerce.number().int("Enter whole shillings").min(1, "Price must be at least 1 KES").max(500000),
  stockQty: z.coerce.number().int().min(0).max(10000),
  pickupLocation: z
    .string()
    .trim()
    .max(120)
    .optional()
    .or(z.literal("").transform(() => undefined)),
  description: z.string().trim().min(15, "Describe the product in at least 15 characters").max(1500),
});

export type ProductSubmissionInput = z.infer<typeof productSubmissionSchema>;

export function slugifyProductTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return base || "forest-product";
}

/** Creates a DRAFT product listing and seller profile scoped to the tenant for review before publishing. */
export async function submitSellerProduct(orgId: string, input: ProductSubmissionInput, currency = "KES") {
  const category = await prisma.productCategory.findUnique({
    where: { orgId_slug: { orgId, slug: input.categorySlug } },
    select: { id: true },
  });
  if (!category) {
    return { ok: false as const, error: "Selected category was not found for this organization." };
  }

  const baseSlug = slugifyProductTitle(input.title);
  const suffix = Math.random().toString(36).slice(2, 6);
  const slug = `${baseSlug}-${suffix}`;

  const created = await prisma.$transaction(async (tx) => {
    const existingProvider = await tx.experienceProvider.findFirst({
      where: { orgId, displayName: input.sellerName },
      select: { id: true },
    });

    const provider = existingProvider
      ? await tx.experienceProvider.update({
          where: { id: existingProvider.id },
          data: {
            contactPhone: input.sellerPhone,
            ...(input.sellerEmail ? { contactEmail: input.sellerEmail } : {}),
          },
          select: { id: true },
        })
      : await tx.experienceProvider.create({
          data: {
            orgId,
            displayName: input.sellerName,
            isCommunityOperated: input.isCommunityOperated,
            contactPhone: input.sellerPhone,
            contactEmail: input.sellerEmail,
          },
          select: { id: true },
        });

    return tx.product.create({
      data: {
        orgId,
        categoryId: category.id,
        providerId: provider.id,
        slug,
        title: input.title,
        description: input.description,
        unitLabel: input.unitLabel,
        priceMinor: input.priceKes * 100,
        currency,
        stockQty: input.stockQty,
        pickupLocation: input.pickupLocation,
        status: "DRAFT",
      },
      select: { id: true, slug: true, status: true },
    });
  });

  return { ok: true as const, product: created };
}
