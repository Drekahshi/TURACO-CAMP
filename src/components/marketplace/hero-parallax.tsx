"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Hero bird — Hartlaub's Turaco photo.
 *
 * Animation sequence (mobile, respects prefers-reduced-motion):
 *   1. CSS  bird-zoom-out  (0.15s delay, 1.8s duration)
 *      Bird starts at scale(1.12) and eases out to scale(1.0). No zoom-in.
 *
 *   2. JS   gliding state  (fires 2.2s after mount — after zoom-out settles)
 *      Gentle upward translate + brightness/saturation bloom via CSS transition.
 *      Scale stays at 1.0 throughout.
 *
 * Desktop: parallax on scroll + group-hover glide on the parent section.
 */
export function HeroParallaxMedia() {
  const layerRef = useRef<HTMLDivElement>(null);
  const [gliding, setGliding] = useState(false);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;

    const reduced  = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;

    if (reduced) return;

    // ── Scroll parallax ───────────────────────────────────────────────────
    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      const y = Math.min(window.scrollY, 700);
      el.style.transform = `translate3d(0, ${(y * 0.18).toFixed(1)}px, 0)`;
    };
    const onScroll = () => { if (!rafId) rafId = requestAnimationFrame(updateParallax); };
    updateParallax();
    window.addEventListener("scroll", onScroll, { passive: true });

    // ── Mobile hover-glide (fires after zoom-out settles) ─────────────────
    // zoom-out: 0.15s delay + 1.8s duration = 1.95s → fire glide at 2.2s
    let glideTimer: ReturnType<typeof setTimeout>;
    if (isMobile) {
      glideTimer = setTimeout(() => setGliding(true), 2200);
    }

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(glideTimer);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="hero-bg-media pointer-events-none absolute inset-0 will-change-transform"
    >
      {/* ── Bird image ── */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/turaco-bird.jpg"
        alt=""
        className={[
          // Base — covers full layer, crest centred
          "absolute inset-0 h-full w-full object-cover object-[center_22%]",

          // ① Zoom-out CSS animation (mobile only via the class, desktop ignores it)
          "hero-bird-zoom-out",

          // ② Hover-glide transition — no scale, only translate + filter
          //    duration-[1600ms] so the drift is slow and cinematic
          "transition-[transform,filter,brightness,opacity] duration-[1600ms] ease-out",

          // Mobile base opacity
          "opacity-90",

          // ② Glide state: upward drift, brightness/saturation bloom, NO scale
          gliding
            ? "translate-y-[-10px] brightness-105 saturate-[1.14]"
            : "translate-y-0     brightness-100 saturate-100",

          // Desktop overrides — right-anchored, opacity lower until group-hover
          "md:translate-y-0 md:object-right-top md:opacity-80",
          "md:group-hover:translate-y-[-6px] md:group-hover:brightness-105",
          "md:group-hover:saturate-[1.18] md:group-hover:opacity-100",
        ].join(" ")}
      />

      {/* ── Gradient masks ── */}

      {/* Mobile — readable text over bird */}
      <div
        className="absolute inset-0 md:hidden"
        style={{
          background: [
            "linear-gradient(to bottom,",
            "  rgba(19,56,38,0.70) 0%,",
            "  rgba(19,56,38,0.16) 28%,",
            "  rgba(19,56,38,0.50) 62%,",
            "  rgba(19,56,38,0.95) 88%)",
          ].join(""),
        }}
      />

      {/* Desktop — left-edge feather blends portrait into green bg */}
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

      {/* Shared top + bottom feathering */}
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

      {/* Warm cream/orange rim glow — mirrors bird's crest tones */}
      <div
        className={[
          "absolute inset-0 transition-opacity duration-[1200ms]",
          gliding ? "opacity-[0.28]" : "opacity-[0.14]",
          "md:opacity-[0.14] md:group-hover:opacity-[0.38]",
        ].join(" ")}
        style={{
          background:
            "radial-gradient(circle at 68% 26%, rgba(235,207,173,0.35) 0%, rgba(200,82,27,0.18) 32%, transparent 60%)",
        }}
      />
    </div>
  );
}
