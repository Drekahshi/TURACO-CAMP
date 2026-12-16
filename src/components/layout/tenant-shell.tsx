import type { CSSProperties, ReactNode } from "react";
import type { Tenant } from "@/modules/organizations/tenant";
import { Header, type NavItem } from "./header";
import { Footer } from "./footer";

export function navFor(tenant: Tenant): NavItem[] {
  const items: NavItem[] = [{ label: "Experiences", href: "/#experiences" }];
  if (tenant.config.modules.products) items.push({ label: "Products", href: "/products" });
  if (tenant.config.modules.publishing) items.push({ label: "Stories", href: "/#stories" });
  items.push({ label: "About", href: "/#about" }, { label: "Contact", href: "/#contact" });
  return items;
}

export function TenantShell({ tenant, children }: { tenant: Tenant; children: ReactNode }) {
  const style = {
    "--brand": tenant.config.branding.primaryColor,
    ...(tenant.config.branding.accentColor ? { "--accent": tenant.config.branding.accentColor } : {}),
  } as CSSProperties;
  const name = tenant.config.content.shortName ?? tenant.name;
  const items = navFor(tenant);

  return (
    <div style={style} className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header name={name} items={items} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer tenant={tenant} items={items} />
    </div>
  );
}
