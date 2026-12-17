"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import type { NavItem } from "./header";

export function MobileNav({ items }: { items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="md:hidden">
      <button
        type="button"
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white/80 hover:text-white"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <X aria-hidden size={22} /> : <Menu aria-hidden size={22} />}
      </button>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-16 z-50 border-t border-[var(--cream)]/15 bg-[var(--brand)] px-4 pb-5 shadow-xl"
        >
          {/* Logo row inside mobile menu */}
          <div className="flex items-center gap-3 border-b border-[var(--cream)]/15 py-4">
            <span className="flex h-10 w-10 overflow-hidden rounded-lg border border-[var(--cream)]/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-turaco-camp.jpg"
                alt=""
                width={40}
                height={40}
                className="h-full w-full object-cover"
              />
            </span>
            <div>
              <p className="font-display text-base font-semibold leading-none text-white">
                Turaco Camp
              </p>
              <p className="font-mono-tag mt-0.5 text-[10px] uppercase tracking-widest text-[var(--cream)]/60">
                Oloolua Forest
              </p>
            </div>
          </div>

          <ul className="flex flex-col pt-1">
            {items.map((i) => (
              <li key={i.href}>
                <Link
                  href={i.href}
                  onClick={() => setOpen(false)}
                  className="block border-b border-[var(--cream)]/10 py-3.5 text-base text-white/85 hover:text-white"
                >
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>

          <Link
            href="/#featured-services"
            onClick={() => setOpen(false)}
            className="btn btn-accent mt-4 w-full justify-center"
          >
            Book an experience
          </Link>
        </nav>
      )}
    </div>
  );
}
