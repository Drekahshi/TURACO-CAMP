import Link from "next/link";
import type { Tenant } from "@/modules/organizations/tenant";
import type { NavItem } from "./header";

export function Footer({ tenant, items }: { tenant: Tenant; items: NavItem[] }) {
  const { contact, shortName } = tenant.config.content;
  const brandName = shortName ?? tenant.name;

  return (
    <footer className="on-dark mt-24 border-t-2 border-[var(--cream)]/35 bg-[var(--brand)] text-white/85">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.4fr_1fr_1.2fr]">

        {/* Brand column */}
        <div>
          <p className="font-display text-2xl font-semibold text-white">{tenant.name}</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-[var(--cream-soft)]/80">
            Community-guided ecotourism, conservation stewardship, and forest crafts in the
            heart of Karen, Nairobi.
          </p>
          <p className="mt-4 font-mono-tag text-[11px] uppercase tracking-widest text-[var(--cream)]/60">
            Open daily · 6:00 AM – 6:00 PM
          </p>
        </div>

        {/* Explore column */}
        <div>
          <p className="font-mono-tag text-xs uppercase tracking-widest text-[var(--cream)]">
            Explore
          </p>
          <nav aria-label="Footer navigation" className="mt-4 grid gap-2 text-sm">
            {items.map((i) => (
              <Link key={i.href} href={i.href} className="hover:text-[var(--cream)]">
                {i.label}
              </Link>
            ))}
            {tenant.config.modules.products && (
              <Link href="/products/sell" className="hover:text-[var(--cream)]">
                List a product
              </Link>
            )}
          </nav>
        </div>

        {/* Contact column */}
        <div>
          <p className="font-mono-tag text-xs uppercase tracking-widest text-[var(--cream)]">
            Visitor Desk
          </p>
          <div className="mt-4 space-y-2 text-sm text-[var(--cream-soft)]/85">
            {contact.address && <p>{contact.address}</p>}
            {contact.phone && <p>{contact.phone}</p>}
            {contact.email && (
              <p>
                <a
                  className="underline underline-offset-2 hover:text-[var(--cream)]"
                  href={`mailto:${contact.email}`}
                >
                  {contact.email}
                </a>
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-5 text-xs text-white/50">
          <p>&copy; {new Date().getFullYear()} {brandName}. All rights reserved.</p>
          <p>Powered by KAI Nuvari</p>
        </div>
      </div>
    </footer>
  );
}
