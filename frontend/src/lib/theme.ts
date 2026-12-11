// Theme + temperament tokens, straight from PIXE_DESIGN_SYSTEM.md.

export type ThemeKey = "aqua" | "coral" | "violet" | "amber";
export type VibeKey = "warm" | "playful" | "calm" | "focused";

export interface Theme {
  name: string;
  /** D = dark/edge, C = main, L = light/highlight (mapped onto the pixel grid). */
  D: string;
  C: string;
  L: string;
  /** Character-screen gradient stops (warm top -> mid -> theme C). */
  g1: string;
  g2: string;
  g3: string;
  /** Glow used behind the face. */
  glow: string;
}

export const THEMES: Record<ThemeKey, Theme> = {
  aqua: { name: "Aqua", D: "#1c9d8b", C: "#46d3bd", L: "#73e6d2", g1: "#f6dcc2", g2: "#a9ddd0", g3: "#46d3bd", glow: "rgba(70,211,189,.45)" },
  coral: { name: "Coral", D: "#c75744", C: "#ef8067", L: "#f7a892", g1: "#fbe2d4", g2: "#f3c3b3", g3: "#ef8067", glow: "rgba(239,128,103,.45)" },
  violet: { name: "Violet", D: "#5f4fc4", C: "#8b7be8", L: "#b3a8f0", g1: "#e7e1fb", g2: "#cbc1f3", g3: "#8b7be8", glow: "rgba(139,123,232,.45)" },
  amber: { name: "Amber", D: "#cf8d22", C: "#f0b24a", L: "#f7c97a", g1: "#fdeccb", g2: "#f6dca0", g3: "#f0b24a", glow: "rgba(240,178,74,.45)" },
};

export interface Vibe {
  name: string;
  desc: string;
  /** One line describing the default disposition, injected into the system prompt. */
  line: string;
}

export const VIBES: Record<VibeKey, Vibe> = {
  warm: { name: "Warm", desc: "Caring, soft, present", line: "warm, caring and gentle by default" },
  playful: { name: "Playful", desc: "Witty, light, fun", line: "playful, witty and light by default, quick with a joke" },
  calm: { name: "Calm", desc: "Grounded, unhurried", line: "calm, grounded and unhurried by default" },
  focused: { name: "Focused", desc: "Crisp, motivating", line: "focused, crisp and motivating by default" },
};

export const DEFAULT_THEME: ThemeKey = "aqua";
export const DEFAULT_VIBE: VibeKey = "warm";

/** The soft, top-lit gradient the character lives on. */
export function screenBg(theme: Theme): string {
  return `linear-gradient(178deg, ${theme.g1} 0%, ${theme.g2} 52%, ${theme.g3} 100%)`;
}
