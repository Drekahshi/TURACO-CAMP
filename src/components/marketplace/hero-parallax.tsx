"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Hero bird background — Hartlaub's Turaco photo.
 *
 * Desktop: right-anchored portrait, scroll parallax, hover glide + bloom.
 * Mobile:  full-width, full-height behind text, auto-glide on mount so touch
 *          users see the same cinematic reveal without needing hover.
 */
export function HeroParallaxMedia() {
  const layerRef  = useRef<HTMLDivElement>(null);
  const imageRef  = useRef<HTMLImageElement>(null);
  const [gliding, setGliding] = useState(false);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;

    // ── Scroll parallax (all screen sizes, skipped if reduced motion) ──
    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      const y = Math.min(window.scrollY, 700);
      el.style.transform = `translate3d(0, ${(y * 0.18).toFixed(1)}px, 0)`;
    };

    if (!reduced) {
      const onScroll = () => { if (!rafId) rafId = requestAnimationFrame(updateParallax); };
      updateParallax();
      window.addEventListener("scroll", onScroll, { passive: true });

      // ── Mobile auto-glide: fires on mount so touch users see the reveal ──
      if (isMobile) {
        // Short delay so the page has painted before the animation starts
        const timer = setTimeout(() => setGliding(true), 400);
        return () => {
          window.removeEventListener("scroll", onScroll);
          if (rafId) cancelAnimationFrame(rafId);
          clearTimeout(timer);
        };
      }

      return () => {
        window.removeEventListener("scroll", onScroll);
        if (rafId) cancelAnimationFrame(rafId);
      };
    }
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="hero-bg-media pointer-events-none absolute inset-0 will-change-transform"
    >
      {/* ── The bird ── */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imageRef}
        src="/images/turaco-bird.jpg"
        alt=""
        /**
         * Mobile:  full-width cover, bird centred, full opacity — it IS the hero.
         *          `gliding` class triggers the CSS glide animation below.
         * Desktop: right-anchored portrait, lower opacity, hover handled by
         *          the parent section's group-hover classes.
         */
        className={[
          // Base
          "absolute inset-0 h-full w-full object-cover",
          // Mobile: centred on the bird's crest, full opacity, CSS glide animation
          "object-[center_22%] opacity-90 hero-bird-glide",
          // Tailwind transition layered on top (handles the JS-triggered state change)
          "transition-all duration-[1400ms] ease-out",
          // Desktop overrides
          "md:object-right-top md:opacity-80",
          "md:group-hover:scale-[1.03] md:group-hover:brightness-105 md:group-hover:saturate-[1.18] md:group-hover:opacity-100",
          // JS-triggered mobile glide state
          gliding ? "scale-[1.04] brightness-105 saturate-[1.12]" : "scale-[1.0] brightness-100 saturate-100",
        ].join(" ")}
      />

      {/* ── Gradient masks ── */}

      {/* Mobile: strong bottom-to-top gradient so text over the bird is readable */}
      <div
        className="absolute inset-0 md:hidden"
        style={{
          background: [
            "linear-gradient(to bottom,",
            "  rgba(19,56,38,0.72) 0%,",       /* top — behind the location tag */
            "  rgba(19,56,38,0.18) 30%,",       /* mid — let the bird breathe */
            "  rgba(19,56,38,0.52) 62%,",       /* lower — lead into forest ridges */
            "  rgba(19,56,38,0.95) 88%)",        /* bottom — solid forest floor */
          ].join(""),
        }}
      />

      {/* Desktop: left-edge feather so the portrait melts into the green bg */}
      <div
        className="absolute inset-0 hidden md:block"
        style={{
          background: [
            "linear-gradient(to right,",
            "  #133826 0%,",
            "  rgba(19,56,38,0.78) 16%,",
            "  rgba(19,56,38,0.22) 36%,",
            "  transparent 56%)",
          ].join(""),
        }}
      />

      {/* Shared top + bottom edge feathering */}
      <div
        className="absolute inset-0"
        style={{
          background: [
            "linear-gradient(to bottom,",
            "  rgba(19,56,38,0.28) 0%,",
            "  transparent 15%,",
            "  transparent 65%,",
            "  rgba(19,56,38,0.95) 100%)",
          ].join(""),
        }}
      />

      {/* Warm cream/orange rim glow — mirrors the bird's crest colour */}
      <div
        className={[
          "absolute inset-0 transition-opacity duration-700",
          // Desktop: subtle until hover
          "opacity-15 md:group-hover:opacity-40",
          // Mobile: glow is always on so the bird pops
          gliding ? "opacity-30" : "opacity-15",
        ].join(" ")}
        style={{
          background:
            "radial-gradient(circle at 68% 28%, rgba(235,207,173,0.32) 0%, rgba(200,82,27,0.18) 32%, transparent 60%)",
        }}
      />
    </div>
  );
}
