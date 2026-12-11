// Renders a CharacterDesign into concrete pixel colours. Shared by PixelFace
// (animated SVG) and the paint editor so they always agree on the base art.
//
// The face is expressive: eyes can blink, look around (gaze), widen or droop;
// the mouth has several shapes. "base" means "use the user's chosen style at
// rest"; the aliveness engine swaps in other expressions over the top.

import { BASE, EYES_CLOSED, EYE_STYLES, MOUTH_TALK, MOUTH_STYLES } from "./pixelGrid";
import { darken, lighten } from "./color";
import type { CharacterDesign } from "./types";

export type EyeState = "base" | "open" | "closed" | "sleepy" | "wide";
export type MouthState = "base" | "idle" | "smile" | "talk" | "yawn" | "frown" | "o";

export interface FaceFrame {
  eyes: EyeState;
  mouth: MouthState;
  /** Pupil/look direction, each -1..1 (x: left/right, y: up/down). */
  gaze: { x: number; y: number };
}

export const RESTING: FaceFrame = { eyes: "base", mouth: "base", gaze: { x: 0, y: 0 } };

export const CANVAS = 32;
const BASE_SIZE = 20;
const OFFSET = (CANVAS - BASE_SIZE) / 2; // 6

function skinRow(marks: Record<number, string>): string {
  const a: string[] = Array.from({ length: 20 }, (_, i) => (i === 0 || i === 19 ? " " : "s"));
  for (const [c, ch] of Object.entries(marks)) {
    const i = +c;
    if (i >= 1 && i <= 18) a[i] = ch;
  }
  return a.join("");
}

function clampDir(n: number): number {
  return Math.max(-1, Math.min(1, Math.round(n)));
}

function eyeRows(eyes: EyeState, gaze: { x: number; y: number }, design: CharacterDesign): [string, string] {
  if (eyes === "closed") return EYES_CLOSED as [string, string];
  if (eyes === "base") return EYE_STYLES[design.eyeStyle] ?? EYE_STYLES.open;

  const dx = clampDir(gaze.x);
  const dy = clampDir(gaze.y);
  const cols = [4 + dx, 5 + dx, 13 + dx, 14 + dx];
  const marks: Record<number, string> = {};
  cols.forEach((c) => (marks[c] = "E"));

  if (eyes === "sleepy") return [skinRow({}), skinRow(marks)]; // droopy lids
  if (eyes === "wide") {
    // a taller, alert eye
    const wide: Record<number, string> = { ...marks };
    [3 + dx, 6 + dx, 12 + dx, 15 + dx].forEach((c) => (wide[c] = "E"));
    return [skinRow(wide), skinRow(wide)];
  }
  // open: bias the filled row by vertical gaze
  const top = dy <= 0 ? marks : {};
  const bot = dy >= 0 ? marks : {};
  return [skinRow(top), skinRow(bot)];
}

function mouthRows(mouth: MouthState, design: CharacterDesign): [string, string] {
  switch (mouth) {
    case "talk":
      return MOUTH_TALK as [string, string];
    case "smile":
      return [skinRow({ 6: "r", 13: "r" }), skinRow({ 7: "r", 8: "r", 9: "r", 10: "r", 11: "r", 12: "r" })];
    case "yawn":
      return [skinRow({ 8: "r", 9: "r", 10: "r", 11: "r" }), skinRow({ 8: "p", 9: "p", 10: "p", 11: "p" })];
    case "frown":
      return [skinRow({ 8: "r", 9: "r", 10: "r", 11: "r" }), skinRow({ 7: "r", 12: "r" })];
    case "o":
      return [skinRow({ 9: "r", 10: "r" }), skinRow({ 9: "p", 10: "p" })];
    case "idle":
      return [skinRow({ 8: "r", 9: "r" }), skinRow({})];
    case "base":
    default:
      return MOUTH_STYLES[design.mouthStyle] ?? MOUTH_STYLES.small;
  }
}

export function designPalette(d: CharacterDesign): Record<string, string> {
  const c = d.colors;
  return {
    D: c.D,
    C: c.C,
    L: c.L,
    s: c.skin,
    S: darken(c.skin, 0.12),
    E: c.eyes,
    b: lighten(c.eyes, 0.12),
    n: c.nose,
    r: c.mouth,
    p: c.mouth,
  };
}

/** Resolve BASE into concrete rows for this design + expression frame. */
function resolveRows(d: CharacterDesign, frame: FaceFrame): string[] {
  const eyes = eyeRows(frame.eyes, frame.gaze, d);
  const mouth = mouthRows(frame.mouth, d);
  return BASE.map((row) => {
    if (row === "EYE1") return eyes[0];
    if (row === "EYE2") return eyes[1];
    if (row === "MTH1") return mouth[0];
    if (row === "MTH2") return mouth[1];
    return row;
  });
}

/**
 * Final CANVAS x CANVAS grid of hex colours (or null = transparent): the built
 * base centred with the chosen expression, plus the free-paint overlay on top.
 */
export function gridColors(d: CharacterDesign, frame: FaceFrame): (string | null)[][] {
  const out: (string | null)[][] = Array.from({ length: CANVAS }, () =>
    Array<string | null>(CANVAS).fill(null)
  );

  if (!d.blank) {
    const pal = designPalette(d);
    const rows = resolveRows(d, frame);
    for (let y = 0; y < BASE_SIZE; y++) {
      const row = rows[y] ?? "";
      for (let x = 0; x < BASE_SIZE; x++) {
        const ch = row[x];
        const c = ch && ch !== " " ? pal[ch] ?? null : null;
        if (c) out[y + OFFSET][x + OFFSET] = c;
      }
    }
  }

  for (const key in d.overlay) {
    const [x, y] = key.split(",").map(Number);
    if (x >= 0 && x < CANVAS && y >= 0 && y < CANVAS) out[y][x] = d.overlay[key];
  }
  return out;
}
