import type { Metadata } from "next";
import type { ReactNode } from "react";
import { env } from "@/lib/env";
import { getTenant } from "@/lib/tenant-context";
import { TenantShell } from "@/components/layout/tenant-shell";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getTenant();
  return {
    metadataBase: new URL(env.CANONICAL_ORIGIN),
    title: { default: tenant.name, template: `%s | ${tenant.name}` },
  };
}

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const tenant = await getTenant();
  return <TenantShell tenant={tenant}>{children}</TenantShell>;
}
