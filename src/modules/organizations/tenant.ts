import { cache } from "react";
import { prisma } from "@/lib/db/client";
import { tenantConfigSchema, type TenantConfig } from "@/config/modules/tenant-config";
import { normalizeHost } from "./host";

export { normalizeHost };

export type Tenant = {
  id: string;
  slug: string;
  name: string;
  primaryHost: string | null;
  config: TenantConfig;
};

export const resolveTenantByHost = cache(async (rawHost: string): Promise<Tenant | null> => {
  const host = normalizeHost(rawHost);
  const row = await prisma.organizationDomain.findUnique({
    where: { host },
    include: { org: { include: { domains: true } } },
  });
  if (!row) return null;
  const configResult = tenantConfigSchema.safeParse(row.org.config);
  if (!configResult.success) {
    console.error(
      `[tenant] Invalid config for org "${row.org.slug}":`,
      configResult.error.flatten()
    );
    return null;
  }
  return {
    id: row.org.id,
    slug: row.org.slug,
    name: row.org.name,
    primaryHost: row.org.domains.find((d) => d.isPrimary)?.host ?? null,
    config: configResult.data,
  };
});
