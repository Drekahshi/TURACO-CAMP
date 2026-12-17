import Link from "next/link";
import { MobileNav } from "./mobile-nav";

export type NavItem = { label: string; href: string };

export function Header({ name, items }: { name: string; items: NavItem[] }) {
  return (
    <header className="on-dark sticky top-0 z-40 border-b border-[var(--cream)]/15 bg-[var(--brand)]/95 text-white backdrop-blur-md">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4">

        {/* Logo lockup */}
        <Link
          href="/"
          aria-label={`${name} — home`}
          className="group flex shrink-0 items-center gap-3"
        >
          {/* Logo badge — yellow bg kept deliberately as brand colour stamp */}
          <span className="relative flex h-10 w-10 shrink-0 overflow-hidden rounded-lg border-2 border-[var(--cream)]/40 shadow-sm transition-all duration-200 group-hover:border-[var(--cream)]/80 group-hover:shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo-turaco-camp.jpg"
              alt=""
              width={40}
              height={40}
              className="h-full w-full object-cover object-center"
            />
          </span>
          {/* Wordmark alongside logo — hidden on very small screens where nav is collapsed */}
          <span className="hidden flex-col sm:flex">
            <span className="font-display text-lg font-semibold leading-none tracking-tight text-white">
              Turaco Camp
            </span>
            <span className="font-mono-tag text-[10px] uppercase tracking-widest text-[var(--cream)]/70">
              Oloolua Forest
            </span>
          </span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Main" className="hidden items-center gap-6 text-sm font-medium md:flex">
          {items.map((i) => (
            <Link
              key={i.href}
              href={i.href}
              className="text-white/80 transition-colors hover:text-[var(--cream)]"
            >
              {i.label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1">
          <Link
            href="/#featured-services"
            className="btn btn-accent hidden text-sm sm:inline-flex"
          >
            Book now
          </Link>
          <MobileNav items={items} />
        </div>
      </div>
    </header>
  );
}
