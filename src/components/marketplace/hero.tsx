import Link from "next/link";
import { HeroParallaxMedia } from "./hero-parallax";

type Props = {
  title: string;
  subtitle: string;
  categories: { slug: string; name: string }[];
};

export function Hero({ title, subtitle, categories }: Props) {
  return (
    <section className="group on-dark relative overflow-hidden bg-[var(--brand)] text-white">
      {/* Crisp right-anchored Turaco bird background with scroll parallax + hover reveal */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <HeroParallaxMedia />
        {/* Warm old-cream and burnt-orange rim glow that blooms subtly around the bird on hover */}
        <div
          className="absolute inset-0 opacity-20 transition-opacity duration-700 group-hover:opacity-45"
          style={{
            background:
              "radial-gradient(circle at 82% 36%, rgba(235,207,173,0.28) 0%, rgba(200,82,27,0.16) 28%, transparent 56%)",
          }}
        />
      </div>

      {/* Turaco violet-cobalt, hot-pink & burnt-orange wing feather layers over forest green & sage ridges */}
      <svg aria-hidden viewBox="0 0 1440 520" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-0 h-full w-full">
        <g
          transform="translate(940 36) rotate(28)"
          className="hero-reveal transition-transform duration-700 ease-out group-hover:translate-x-2 group-hover:-translate-y-1"
          style={{ animationDelay: ".25s" }}
        >
          <path d="M-24 12 C 62 -46 210 18 286 156 C 186 174 44 134 -24 12 Z" fill="var(--cobalt)" opacity=".55" />
          <path d="M0 0 C 90 -30 250 40 330 190 C 220 200 70 150 0 0 Z" fill="var(--accent)" opacity=".68" />
          <path d="M24 22 C 110 26 218 82 296 172 C 204 168 94 120 24 22 Z" fill="var(--burnt-orange)" opacity=".35" />
          <path d="M8 6 C 120 40 230 110 322 186" stroke="#ebcfad" strokeOpacity=".6" strokeWidth="3" fill="none" />
        </g>
        <path d="M0 385 C 180 330 330 415 540 365 C 760 315 900 405 1100 355 C 1250 320 1360 355 1440 335 L1440 520 L0 520Z" fill="#1b4d34" fillOpacity=".82" />
        <path d="M0 435 C 200 392 360 458 580 424 C 800 392 960 458 1160 416 C 1290 392 1380 416 1440 406 L1440 520 L0 520Z" fill="#3b6b50" fillOpacity=".9" />
        <path d="M0 478 C 220 452 420 502 640 478 C 860 452 1040 502 1240 472 C 1340 458 1400 468 1440 464 L1440 520 L0 520Z" fill="#73937e" />
      </svg>

      <div className="relative mx-auto max-w-6xl px-4 pb-44 pt-16 md:pb-56 md:pt-24">
        <span className="font-mono-tag hero-reveal inline-flex items-center gap-2 rounded-full border border-[var(--cream)]/45 bg-[var(--brand)]/75 px-3.5 py-1 text-xs uppercase text-[var(--cream)] backdrop-blur-sm">
          <span className="h-2 w-2 rounded-full bg-[var(--burnt-orange)]" aria-hidden />
          Oloolua Forest · Karen, Nairobi
        </span>

        <h1 className="font-display hero-reveal mt-4 max-w-xl text-4xl font-semibold leading-[1.06] drop-shadow-md md:text-6xl">
          {title}
        </h1>
        <p className="hero-reveal mt-5 max-w-lg text-lg text-[var(--cream-soft)] drop-shadow-sm" style={{ animationDelay: ".1s" }}>
          {subtitle}
        </p>

        <div className="hero-reveal mt-8 flex flex-wrap gap-3" style={{ animationDelay: ".2s" }}>
          <Link href="/#featured-services" className="btn btn-accent transition-transform duration-200 hover:-translate-y-0.5">
            Book a forest service
          </Link>
          <Link href="/products" className="btn btn-outline bg-[var(--brand)]/55 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5">
            Visit the shop
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          {categories.length > 0 && (
            <nav aria-label="Browse by activity" className="hero-reveal flex max-w-xl flex-wrap gap-2" style={{ animationDelay: ".3s" }}>
              {categories.slice(0, 6).map((c) => (
                <Link
                  key={c.slug}
                  href={`/?category=${c.slug}#experiences`}
                  className="rounded-full border border-[var(--cream)]/45 bg-[var(--brand)]/65 px-4 py-1.5 text-sm text-[var(--cream-soft)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--burnt-orange)] hover:bg-[var(--brand)]/90"
                >
                  {c.name}
                </Link>
              ))}
            </nav>
          )}

          <span className="font-mono-tag hidden items-center gap-2 rounded-full border border-[var(--cream)]/45 bg-[var(--brand)]/75 px-3 py-1 text-[11px] uppercase text-[var(--cream)] backdrop-blur-sm transition-colors duration-300 group-hover:border-[var(--cream)]/80 md:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
            Hartlaub&apos;s Turaco · Oloolua
          </span>
        </div>
      </div>
    </section>
  );
}
