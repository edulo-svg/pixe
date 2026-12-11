// Free-paint canvas: the built base shown as an editable grid. Click or drag to
// paint cells with the current colour; erase reverts a cell to the base. Zoom
// in/out for fine detail — the view scrolls when zoomed past the frame.

import { useRef, useState } from "react";
import { gridColors, CANVAS, RESTING } from "../lib/face";
import type { CharacterDesign } from "../lib/types";

interface Props {
  design: CharacterDesign;
  color: string;
  erasing: boolean;
  onPaint: (x: number, y: number) => void;
}

const BASE_PX = 208; // canvas size at 100%
const MIN_ZOOM = 1;
const MAX_ZOOM = 5;

export function PixelEditor({ design, color, erasing, onPaint }: Props) {
  const painting = useRef(false);
  const [zoom, setZoom] = useState(1);
  const grid = gridColors(design, RESTING);
  const px = BASE_PX * zoom;

  const clamp = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));

  return (
    <div className="painter-stage">
      <div className="painter-wrap">
        <div
          className="painter"
          style={{
            width: px,
            height: px,
            gridTemplateColumns: `repeat(${CANVAS}, 1fr)`,
            gridTemplateRows: `repeat(${CANVAS}, 1fr)`,
          }}
          onPointerDown={() => (painting.current = true)}
          onPointerUp={() => (painting.current = false)}
          onPointerLeave={() => (painting.current = false)}
          role="application"
          aria-label="Pixel canvas"
        >
          {grid.map((row, y) =>
            row.map((fill, x) => (
              <button
                key={`${x}-${y}`}
                className="painter__cell"
                style={{ background: fill ?? "transparent" }}
                aria-label={`pixel ${x}, ${y}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  painting.current = true;
                  onPaint(x, y);
                }}
                onPointerEnter={() => {
                  if (painting.current) onPaint(x, y);
                }}
              />
            ))
          )}
        </div>
      </div>

      <span className="painter__tool" aria-hidden="true">
        {erasing ? "eraser" : <i style={{ background: color }} />}
      </span>

      <div className="zoombar">
        <button
          className="zoombtn"
          onClick={() => setZoom((z) => clamp(z - 1))}
          disabled={zoom <= MIN_ZOOM}
          aria-label="Zoom out"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="11" width="14" height="2" rx="1" /></svg>
        </button>
        <span className="zoombar__level">{Math.round(zoom * 100)}%</span>
        <button
          className="zoombtn"
          onClick={() => setZoom((z) => clamp(z + 1))}
          disabled={zoom >= MAX_ZOOM}
          aria-label="Zoom in"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z" /></svg>
        </button>
      </div>
    </div>
  );
}
