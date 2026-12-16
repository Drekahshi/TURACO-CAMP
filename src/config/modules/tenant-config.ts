import { z } from "zod";

export const tenantConfigSchema = z.object({
  branding: z.object({
    logoUrl: z.string().optional(),
    partnerLogoUrl: z.string().optional(),
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  }),
  modules: z.object({
    marketplace: z.boolean(),
    products: z.boolean().default(true),
    bookings: z.boolean(),
    publishing: z.boolean(),
    training: z.boolean(),
    conservation: z.boolean(),
    water: z.boolean(),
    agreements: z.boolean(),
  }),
  booking: z
    .object({
      holdMinutes: z.number().int().min(1).max(60).optional(),
      currency: z.string().length(3).default("KES"),
    })
    .default({ currency: "KES" }),
  // Public copy. Everything here is optional: nothing is invented when it is missing.
  content: z
    .object({
      shortName: z.string().max(40).optional(),
      heroTitle: z.string().max(90).optional(),
      heroSubtitle: z.string().max(200).optional(),
      about: z.string().max(2000).optional(),
      contact: z
        .object({
          email: z.string().email().optional(),
          phone: z.string().max(60).optional(),
          address: z.string().max(200).optional(),
          mapUrl: z.string().url().optional(),
        })
        .default({}),
    })
    .default({ contact: {} }),
});

export type TenantConfig = z.infer<typeof tenantConfigSchema>;
