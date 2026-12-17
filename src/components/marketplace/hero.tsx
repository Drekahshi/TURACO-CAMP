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

      {/* ── Bird background — fills the whole section ── */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <HeroParallaxMedia />
      </div>

      {/* ── Forest ridge silhouettes ── */}
      <svg
        aria-hidden
        viewBox="0 0 1440 220"
        preserveAspectRatio="xMidYMax slice"
        className="pointer-events-none absolute bottom-0 inset-x-0 w-full"
        style={{ height: "220px" }}
      >
        <path
          d="M0 100 C 180 55 330 125 540 80 C 760 35 900 115 1100 65 C 1250 30 1360 65 1440 50 L1440 220 L0 220Z"
          fill="#1b4d34" fillOpacity=".88"
        />
        <path
          d="M0 140 C 200 105 360 162 580 132 C 800 102 960 158 1160 120 C 1290 102 1380 120 1440 112 L1440 220 L0 220Z"
          fill="#3b6b50" fillOpacity=".95"
        />
        <path
          d="M0 178 C 220 158 420 196 640 178 C 860 158 1040 196 1240 170 C 1340 158 1400 168 1440 164 L1440 220 L0 220Z"
          fill="#73937e"
        />
      </svg>

      {/* ── Content grid ───────────────────────────────────────────────────
           Mobile : single column, text at top, bird fills behind
           Desktop: two equal columns — text left, bird right (open space)
                    The bird image uses object-contain object-right-top in
                    hero-parallax so it fills its half naturally.
      ──────────────────────────────────────────────────────────────────── */}
      <div className="relative mx-auto grid min-h-[92svh] max-w-6xl grid-cols-1 items-center px-4 py-20 md:min-h-[88svh] md:grid-cols-2 md:py-24">

        {/* Left column — text */}
        <div className="flex flex-col gap-5 md:pr-8">

          {/* Location pill */}
          <span className="font-mono-tag hero-reveal inline-flex w-fit items-center gap-2 rounded-full border border-[var(--cream)]/45 bg-[var(--brand)]/80 px-3.5 py-1 text-xs uppercase text-[var(--cream)] backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-[var(--burnt-orange)]" aria-hidden />
            Oloolua Forest · Karen, Nairobi
          </span>

          {/* Headline */}
          <h1
            className="font-display hero-reveal text-4xl font-semibold leading-[1.06] drop-shadow-md sm:text-5xl md:text-5xl lg:text-6xl"
            style={{ animationDelay: ".05s" }}
          >
            {title}
          </h1>

          {/* Subtitle */}
          <p
            className="hero-reveal max-w-sm text-base leading-relaxed text-[var(--cream-soft)] drop-shadow-sm md:text-lg"
            style={{ animationDelay: ".12s" }}
          >
            {subtitle}
          </p>

          {/* CTAs */}
          <div
            className="hero-reveal flex flex-wrap gap-3"
            style={{ animationDelay: ".2s" }}
          >
            <Link
              href="/#featured-services"
              className="btn btn-accent transition-transform duration-200 hover:-translate-y-0.5"
            >
              Reserve your spot
            </Link>
            <Link
              href="/products"
              className="btn btn-outline bg-[var(--brand)]/55 backdrop-blur-sm transition-transform duration-200 hover:-translate-y-0.5"
            >
              Visit the shop
            </Link>
          </div>

          {/* Category chips */}
          {categories.length > 0 && (
            <nav
              aria-label="Browse by activity"
              className="hero-reveal flex flex-wrap gap-2"
              style={{ animationDelay: ".28s" }}
            >
              {categories.slice(0, 5).map((c) => (
                <Link
                  key={c.slug}
                  href={`/?category=${c.slug}#experiences`}
                  className="rounded-full border border-[var(--cream)]/40 bg-[var(--brand)]/65 px-3.5 py-1.5 text-sm text-[var(--cream-soft)] backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--burnt-orange)] hover:bg-[var(--brand)]/90"
                >
                  {c.name}
                </Link>
              ))}
            </nav>
          )}

          {/* Species credit — shows below chips */}
          <span className="font-mono-tag hero-reveal inline-flex w-fit items-center gap-2 rounded-full border border-[var(--cream)]/30 bg-[var(--brand)]/70 px-3 py-1 text-[10px] uppercase text-[var(--cream)]/70 backdrop-blur-sm transition-colors duration-300 group-hover:border-[var(--cream)]/60 group-hover:text-[var(--cream)]"
            style={{ animationDelay: ".34s" }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden />
            Hartlaub&apos;s Turaco · Oloolua Forest
          </span>
        </div>

        {/* Right column — deliberately empty on desktop so the bird owns this space.
            On mobile the bird fills behind the single-column text. */}
        <div className="hidden md:block" aria-hidden />
      </div>
    </section>
  );
}
