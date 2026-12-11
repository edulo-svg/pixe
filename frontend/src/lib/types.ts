import type { ThemeKey, VibeKey } from "./theme";
import { lighten, darken } from "./color";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  /** Hidden system-style turns (e.g. the first-greeting nudge) aren't shown. */
  hidden?: boolean;
}

export type Gender = "male" | "female";
export type EyeStyle = "open" | "dot" | "sleepy";
export type MouthStyle = "small" | "smile" | "neutral";

/** Everything that defines how a custom companion looks. */
export interface CharacterDesign {
  colors: {
    D: string; // body edge / shadow
    C: string; // body main
    L: string; // body highlight
    skin: string;
    eyes: string;
    mouth: string;
    nose: string;
  };
  eyeStyle: EyeStyle;
  mouthStyle: MouthStyle;
  /** Free-paint overrides on top of the built base: key "x,y" -> hex. */
  overlay: Record<string, string>;
  /** When true, hide the built base — the overlay IS the whole character. */
  blank?: boolean;
}

/** Everything persisted about one companion. */
export interface Companion {
  id: string;
  name: string;
  /** Legacy preset theme — kept for companions made before custom design. */
  theme: ThemeKey;
  vibe: VibeKey;
  gender?: Gender;
  /** Accent colour that drives the room + UI gradient. */
  accent?: string;
  /** Present for custom-designed companions; absent = legacy preset look. */
  design?: CharacterDesign;
  /** Durable facts the companion "knows" about the user. */
  facts: string[];
  /** Short rolling summary of recent context. */
  summary: string;
  createdAt: number;
  lastSeen: number;
}

/** A pleasant starting character the user then customises. */
export function defaultDesign(base = "#46d3bd"): CharacterDesign {
  return {
    colors: {
      C: base,
      L: lighten(base, 0.2),
      D: darken(base, 0.24),
      skin: "#f4cba4",
      eyes: "#3a2c22",
      mouth: "#e76a63",
      nose: "#9486e8",
    },
    eyeStyle: "open",
    mouthStyle: "small",
    overlay: {},
  };
}

export function newCompanion(opts: {
  name: string;
  gender?: Gender;
  design: CharacterDesign;
  accent: string;
  theme?: ThemeKey;
  vibe?: VibeKey;
}): Companion {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    name: opts.name.trim() || "Pix",
    theme: opts.theme ?? "aqua",
    vibe: opts.vibe ?? "warm",
    gender: opts.gender,
    accent: opts.accent,
    design: opts.design,
    facts: [],
    summary: "",
    createdAt: now,
    lastSeen: now,
  };
}
