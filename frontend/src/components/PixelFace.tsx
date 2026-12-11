// The living face: a 20x20 grid rendered to crisp SVG <rect>s. Renders from a
// custom CharacterDesign + expression frame when given one, otherwise falls back
// to the legacy theme-recoloured template.

import { useMemo } from "react";
import { resolveFace, FIXED_COLORS } from "../lib/pixelGrid";
import { gridColors, CANVAS, RESTING, type FaceFrame } from "../lib/face";
import type { Theme } from "../lib/theme";
import type { CharacterDesign } from "../lib/types";

interface Props {
  theme: Theme;
  size?: number;
  design?: CharacterDesign;
  /** Full expression frame (preferred). */
  frame?: FaceFrame;
  /** Legacy simple animation flags (used where there's no aliveness engine). */
  eyesOpen?: boolean;
  mouthOpen?: boolean;
}

export function PixelFace({ theme, size = 210, design, frame, eyesOpen, mouthOpen }: Props) {
  // Resolve an effective frame from either the rich frame or the legacy flags.
  const eff: FaceFrame = frame ?? {
    eyes: eyesOpen === false ? "closed" : "base",
    mouth: mouthOpen ? "talk" : "base",
    gaze: RESTING.gaze,
  };

  const rects = useMemo(() => {
    const out: JSX.Element[] = [];

    if (design) {
      const grid = gridColors(design, eff);
      for (let y = 0; y < CANVAS; y++) {
        for (let x = 0; x < CANVAS; x++) {
          const fill = grid[y][x];
          if (fill) out.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />);
        }
      }
      return out;
    }

    // Legacy template path (companions made before custom design).
    const palette: Record<string, string> = { D: theme.D, C: theme.C, L: theme.L, ...FIXED_COLORS };
    const rows = resolveFace({
      eyesOpen: eff.eyes !== "closed",
      mouthOpen: eff.mouth === "talk",
    });
    rows.forEach((row, y) => {
      for (let x = 0; x < 20; x++) {
        const ch = row[x];
        const fill = ch && ch !== " " ? palette[ch] : undefined;
        if (fill) out.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />);
      }
    });
    return out;
  }, [design, theme, eff.eyes, eff.mouth, eff.gaze.x, eff.gaze.y]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={design ? `0 0 ${CANVAS} ${CANVAS}` : "0 0 20 20"}
      shapeRendering="crispEdges"
      role="img"
      aria-label="Pixel companion face"
      style={{ display: "block" }}
    >
      {rects}
    </svg>
  );
}
