import type { CSSProperties } from "react";

const PALETTES = [
  ["#133826", "#5e836a"],
  ["#1b4933", "#73937e"],
  ["#24563b", "#8aa892"],
  ["#163f2d", "#4f755d"],
];

/** Stable forest-and-sage gradient used when an experience or product has no photo yet. */
export function coverStyle(seed: string): CSSProperties {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [a, b] = PALETTES[h % PALETTES.length]!;
  return { background: `linear-gradient(145deg, ${a}, ${b})` };
}
