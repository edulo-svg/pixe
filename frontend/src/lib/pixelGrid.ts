// The pixel character + logo glyph grids, from PIXE_DESIGN_SYSTEM.md.
// One char = one pixel. D/C/L are remapped to the chosen theme; everything
// else (skin, eyes, nose, mouth) stays fixed.

// 20x20 face. Eye + mouth rows are placeholders, swapped at render time.
export const BASE: string[] = [
  "  CC            CC  ",
  " DCC            CCD ",
  " DLCC          CCLD ",
  " DLLCC        CCLLD ",
  " DLLCCC      CCCLLD ",
  " DLLCCCssssssCCCLLD ",
  " DLCCsssCCCCsssCCLD ",
  " LCsssssCCCCsssssCL ",
  " sCssssssCCssssssCs ",
  "EYE1",
  "EYE2",
  " ssssssssssssssssss ",
  " ssssssssnnssssssss ",
  "MTH1",
  "MTH2",
  " SssssssssssssssssS ",
  " CCssssssssssssssCC ",
  " CCCCssssssssssCCCC ",
  " CCCCCCssssssCCCCCC ",
  " CCCCCCCCssCCCCCCCC ",
];

export const EYES_OPEN = [" sssEEsssssssEEssss ", " sssEEsssssssEEssss "];
export const EYES_CLOSED = [" sssbbsssssssbbssss ", " ssbssbsssssbssbsss "];
export const MOUTH_IDLE = [" ssssssssrrssssssss ", " ssssssssssssssssss "];
export const MOUTH_TALK = [" sssssssprrpsssssss ", " ssssssssppssssssss "];

// --- swappable part styles for the character designer ---
// A 20-wide skin row (space border at the edges) with marks at given columns.
function skinRow(marks: Record<number, string>): string {
  const a: string[] = Array.from({ length: 20 }, (_, i) => (i === 0 || i === 19 ? " " : "s"));
  for (const [c, ch] of Object.entries(marks)) a[+c] = ch;
  return a.join("");
}

export const EYE_STYLES: Record<string, [string, string]> = {
  open: [skinRow({ 4: "E", 5: "E", 13: "E", 14: "E" }), skinRow({ 4: "E", 5: "E", 13: "E", 14: "E" })],
  dot: [skinRow({ 5: "E", 13: "E" }), skinRow({ 5: "E", 13: "E" })],
  sleepy: [skinRow({}), skinRow({ 4: "E", 5: "E", 13: "E", 14: "E" })],
};

export const MOUTH_STYLES: Record<string, [string, string]> = {
  small: [skinRow({ 8: "r", 9: "r" }), skinRow({})],
  smile: [skinRow({ 6: "r", 13: "r" }), skinRow({ 7: "r", 8: "r", 9: "r", 10: "r", 11: "r", 12: "r" })],
  neutral: [skinRow({ 7: "r", 8: "r", 9: "r", 10: "r", 11: "r", 12: "r" }), skinRow({})],
};

// Fixed (never-themed) character colours.
export const FIXED_COLORS: Record<string, string> = {
  s: "#f4cba4", // skin
  S: "#e7b88e", // skin shadow
  E: "#3a2c22", // eye open
  b: "#5a4435", // eye closed
  n: "#9486e8", // nose
  r: "#e76a63", // mouth red
  p: "#7d6fd6", // mouth purple
};

export interface FaceFrame {
  eyesOpen: boolean;
  mouthOpen: boolean;
}

/** Resolve the BASE grid into concrete rows for a given animation frame. */
export function resolveFace({ eyesOpen, mouthOpen }: FaceFrame): string[] {
  return BASE.map((row) => {
    if (row === "EYE1") return (eyesOpen ? EYES_OPEN : EYES_CLOSED)[0];
    if (row === "EYE2") return (eyesOpen ? EYES_OPEN : EYES_CLOSED)[1];
    if (row === "MTH1") return (mouthOpen ? MOUTH_TALK : MOUTH_IDLE)[0];
    if (row === "MTH2") return (mouthOpen ? MOUTH_TALK : MOUTH_IDLE)[1];
    return row;
  });
}

// 11x11 logo glyph.
export const GLYPH: string[] = [
  ".CCCCCCCCC.",
  "CWLLLLLLLLC",
  "CLLLLLLLLLC",
  "CCCCCCCCCCC",
  "CCCCCCCCCCC",
  "CCbbCCCbbCC",
  "CCbbCCCbbCC",
  "CCCCCCCCCCC",
  "CCCCCCCCCCC",
  "DDDDDDDDDDD",
  ".DDDDDDDDD.",
];

export const GLYPH_COLORS: Record<string, string> = {
  L: "#73e6d2",
  C: "#46d3bd",
  D: "#2bb9a4",
  b: "#06231f",
  W: "#bff5ec",
};
