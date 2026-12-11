// The 11x11 logo glyph, rendered to crisp SVG. Used in the header lockup.

import { GLYPH, GLYPH_COLORS } from "../lib/pixelGrid";

export function PixGlyph({ size = 22 }: { size?: number }) {
  const rects: JSX.Element[] = [];
  GLYPH.forEach((row, y) => {
    for (let x = 0; x < 11; x++) {
      const fill = GLYPH_COLORS[row[x]];
      if (fill) {
        rects.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={fill} />);
      }
    }
  });
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 11 11"
      shapeRendering="crispEdges"
      aria-hidden="true"
      style={{ display: "block", filter: "drop-shadow(0 2px 6px rgba(70,211,189,.4))" }}
    >
      {rects}
    </svg>
  );
}
