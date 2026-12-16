"use client";

import { useEffect, useRef } from "react";

/**
 * GPU-accelerated scroll parallax wrapper for the right-anchored Hero bird background.
 * Keeps the portrait photo near native 1:1 width so it stays sharp instead of stretching full-width.
 */
export function HeroParallaxMedia() {
  const layerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = layerRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const y = Math.min(window.scrollY, 700);
      const translateY = y * 0.22;
      el.style.transform = `translate3d(0, ${translateY.toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className="hero-bg-media pointer-events-none absolute -bottom-24 -top-8 right-0 w-full will-change-transform md:w-[460px] lg:w-[500px]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/turaco-bird.jpg"
        alt=""
        className="hero-bg-media h-full w-full object-cover object-[center_18%] opacity-45 contrast-[1.06] saturate-[1.1] transition-all duration-700 ease-out group-hover:scale-[1.03] group-hover:brightness-105 group-hover:saturate-[1.18] md:opacity-95 md:group-hover:opacity-100"
      />
      {/* Left edge feathering so the portrait photo melts smoothly into the forest green background */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to right, #133826 0%, rgba(19,56,38,0.72) 18%, rgba(19,56,38,0.18) 38%, transparent 58%)",
        }}
      />
      {/* Top/bottom soft edge feathering */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(19,56,38,0.35) 0%, transparent 18%, transparent 68%, rgba(19,56,38,0.92) 100%)",
        }}
      />
    </div>
  );
}
