import Link from "next/link";
import { MobileNav } from "./mobile-nav";

export type NavItem = { label: string; href: string };

export function Header({ name, items }: { name: string; items: NavItem[] }) {
  return (
    <header className="on-dark sticky top-0 z-40 border-b border-[var(--cream)]/15 bg-[var(--brand)]/92 text-white backdrop-blur-md">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="font-display min-w-0 truncate text-2xl font-semibold tracking-tight text-white hover:text-[var(--cream)]">
          {name}
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-medium md:flex">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className="text-white/85 transition-colors hover:text-[var(--cream)]">
              {i.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/#featured-services" className="btn btn-accent">
            Book now
          </Link>
          <MobileNav items={items} />
        </div>
      </div>
    </header>
  );
}
