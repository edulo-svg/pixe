// Small colour helpers so a whole theme (character shades + room gradient) can
// be derived from a single user-picked colour.

export function clampHex(hex: string): string {
  const h = hex.trim();
  return /^#[0-9a-fA-F]{6}$/.test(h) ? h.toLowerCase() : "#46d3bd";
}

function toRgb(hex: string): [number, number, number] {
  const h = clampHex(hex).slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function toHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Mix a colour toward white (amt>0) or black (amt<0), amt in -1..1. */
export function shade(hex: string, amt: number): string {
  const [r, g, b] = toRgb(hex);
  if (amt >= 0) return toHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  const k = 1 + amt;
  return toHex(r * k, g * k, b * k);
}

export const lighten = (hex: string, amt = 0.18) => shade(hex, amt);
export const darken = (hex: string, amt = 0.22) => shade(hex, -amt);

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = toRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

import type { Theme } from "./theme";

/** Build a full character/room Theme from a single accent colour. */
export function deriveTheme(accent: string): Theme {
  const C = clampHex(accent);
  return {
    name: "Custom",
    D: darken(C, 0.24),
    C,
    L: lighten(C, 0.2),
    // soft top-lit gradient: very light tint -> mid -> the colour itself
    g1: lighten(C, 0.74),
    g2: lighten(C, 0.4),
    g3: C,
    glow: withAlpha(C, 0.45),
  };
}
