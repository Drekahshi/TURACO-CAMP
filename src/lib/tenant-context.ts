import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { resolveTenantByHost, type Tenant } from "@/modules/organizations/tenant";

/** Resolves the current tenant from the request host. Unknown hosts get a 404. */
export async function getTenant(): Promise<Tenant> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const tenant = await resolveTenantByHost(host);
  if (!tenant) notFound();
  return tenant;
}
