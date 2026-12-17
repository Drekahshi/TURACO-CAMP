"use client";

import { useEffect, useRef, useState } from "react";

export function HeroParallaxMedia() {
  const layerRef  = useRef<HTMLDivElement>(null);
  const [zoomed, setZoomed]   = useState(true);  // starts zoomed in
  const [gliding, setGliding] = useState(false); // hover-glide fires after zoom-out

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setZoomed(false);
      return;
    }

    const el = layerRef.current;

    // ── Scroll parallax ───────────────────────────────────────────────────
    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      if (!el) return;
      const y = Math.min(window.scrollY, 600);
      el.style.transform = `translate3d(0, ${(y * 0.14).toFixed(1)}px, 0)`;
    };
    const onScroll = () => { if (!rafId) rafId = requestAnimationFrame(updateParallax); };
    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });

    // ── Zoom-out: start zoomed, ease to natural after 120ms ──────────────
    const zoomTimer  = setTimeout(() => setZoomed(false), 120);

    // ── Glide: fires after zoom-out finishes (120ms + 1600ms transition) ─
    const glideTimer = setTimeout(() => setGliding(true), 1900);

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(zoomTimer);
      clearTimeout(glideTimer);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="hero-bg-media pointer-events-none absolute inset-0 will-change-transform"
    >
      {/* ── Bird image ─────────────────────────────────────────────────────
          460×615 portrait. Object position keeps the crest + full body
          visible — the bird is the hero, not wallpaper.

          Mobile : fills full section, positioned centre-right so the
                   bird body is in the right 55% of the frame.
          Desktop: same but we let the CSS split in hero.tsx give it space.
      ──────────────────────────────────────────────────────────────────── */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/turaco-bird.jpg"
        alt=""
        className={[
          "absolute inset-0 h-full w-full",
          // Keep the whole bird visible — don't crop to a sliver
          "object-contain object-right-top",
          // Zoom-out: start at 1.1 → settle at 1.0
          "transition-[transform,filter] duration-[1600ms] ease-out",
          zoomed
            ? "scale-110 brightness-90 saturate-90"
            : "scale-100 brightness-100 saturate-100",
          // Glide after zoom-out: upward drift + colour bloom, no scale change
          gliding ? "-translate-y-2 brightness-[1.06] saturate-[1.15]" : "",
          // Desktop group-hover glide
          "md:group-hover:-translate-y-3 md:group-hover:brightness-[1.07] md:group-hover:saturate-[1.2]",
        ].filter(Boolean).join(" ")}
      />

      {/* ── Gradient masks ─────────────────────────────────────────────────
          Goal: text stays readable, bird stays VISIBLE.
          Use a single directional gradient on each side — not stacked layers.
      ──────────────────────────────────────────────────────────────────── */}

      {/* Left mask — covers text area, fades out before the bird */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to right, rgba(19,56,38,0.96) 0%, rgba(19,56,38,0.82) 28%, rgba(19,56,38,0.35) 52%, transparent 72%)",
        }}
      />

      {/* Bottom mask — forest floor blends with ridge SVG */}
      <div
        className="absolute inset-x-0 bottom-0 h-48"
        style={{
          background:
            "linear-gradient(to bottom, transparent 0%, rgba(19,56,38,0.92) 100%)",
        }}
      />

      {/* Top mask — thin vignette so header border reads cleanly */}
      <div
        className="absolute inset-x-0 top-0 h-24"
        style={{
          background:
            "linear-gradient(to bottom, rgba(19,56,38,0.55) 0%, transparent 100%)",
        }}
      />

      {/* Warm glow around the bird — mirrors crest & turacin colours */}
      <div
        className={[
          "absolute inset-0 transition-opacity duration-[1200ms]",
          gliding ? "opacity-40" : "opacity-20",
          "md:opacity-20 md:group-hover:opacity-50",
        ].join(" ")}
        style={{
          background:
            "radial-gradient(ellipse 55% 65% at 78% 38%, rgba(235,207,173,0.38) 0%, rgba(200,82,27,0.22) 40%, transparent 70%)",
        }}
      />
    </div>
  );
}
