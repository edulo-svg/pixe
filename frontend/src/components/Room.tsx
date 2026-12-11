// The companion's room — a cozy, lived-in pixel scene drawn entirely in code as
// one SVG that covers the screen. Window with a city view, a desk with a glowing
// monitor + lamp, a tall bookshelf, a wall clock, hanging plants and string
// lights. Time of day drives the sky, lamps and mood (a wash is layered on top
// by the world). Kept flat + blocky so it sits in the same art style as the
// character rather than swallowing it.

import type { WorldLook } from "../lib/world";
import type { Theme } from "../lib/theme";

interface Props {
  look: WorldLook;
  theme: Theme;
}

export function Room({ look, theme }: Props) {
  const night = look.night;
  const [skyTop, skyBottom] = look.sky;

  const wall = night ? "#352f4c" : "#c89b78";
  const wallDark = night ? "#2c2740" : "#b78a66";
  const floor = night ? "#473a4a" : "#9c6b45";
  const floorDark = night ? "#3a3040" : "#834e30";
  const wood = night ? "#4a3b42" : "#7a4f2c";
  const woodDark = night ? "#3a2e36" : "#5e3c20";

  const bookColors = ["#b5563f", "#cf9445", "#4f8a6b", "#3f6ea5", "#8a5aa5", theme.C, "#c2693f", "#5a7d4f"];
  const bulbColors = ["#ffd98a", theme.L, "#ff9e7a", "#a7e0d2", "#ffd98a", theme.C];

  // a row of colourful book spines
  const books = (x: number, y: number, n: number, h = 9) =>
    Array.from({ length: n }, (_, i) => {
      const w = 1.6 + (i % 3) * 0.5;
      const bx = x + i * 2.4;
      const bh = h - ((i * 7) % 4);
      return <rect key={`${x}-${y}-${i}`} x={bx} y={y + (h - bh)} width={w} height={bh} fill={bookColors[(i + x) % bookColors.length]} />;
    });

  return (
    <svg
      className="room"
      viewBox="0 0 200 140"
      preserveAspectRatio="xMidYMid slice"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skyTop} />
          <stop offset="100%" stopColor={skyBottom} />
        </linearGradient>
        <radialGradient id="lampGlow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="rgba(255,221,150,0.6)" />
          <stop offset="100%" stopColor="rgba(255,221,150,0)" />
        </radialGradient>
        <radialGradient id="screenGlow" cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="rgba(120,200,230,0.45)" />
          <stop offset="100%" stopColor="rgba(120,200,230,0)" />
        </radialGradient>
        <clipPath id="winClip">
          <rect x="71" y="17" width="58" height="47" />
        </clipPath>
      </defs>

      {/* ---- wall + floor ---- */}
      <rect x="0" y="0" width="200" height="106" fill={wall} />
      <rect x="0" y="0" width="200" height="5" fill={wallDark} opacity="0.5" />
      <rect x="0" y="104" width="200" height="3" fill={woodDark} />
      <rect x="0" y="107" width="200" height="33" fill={floor} />
      {[10, 46, 100, 154, 190].map((x) => (
        <rect key={x} x={x} y="107" width="1.6" height="33" fill={floorDark} opacity="0.5" />
      ))}
      <rect x="0" y="122" width="200" height="1.4" fill={floorDark} opacity="0.4" />

      {/* ---- string lights across the top ---- */}
      <path d="M0 7 Q50 16 100 8 T200 9" fill="none" stroke={woodDark} strokeWidth="0.6" opacity="0.7" />
      {Array.from({ length: 13 }, (_, i) => {
        const x = 6 + i * 15;
        const y = 8 + Math.sin(i) * 2 + (i % 2) * 1.5;
        return (
          <rect
            key={i}
            className="room-anim bulb"
            style={{ animationDelay: `${(i % 5) * 0.6}s` }}
            x={x}
            y={y}
            width="2"
            height="2.4"
            rx="1"
            fill={bulbColors[i % bulbColors.length]}
          />
        );
      })}

      {/* ---- window with city view ---- */}
      <rect x="67" y="13" width="66" height="54" fill={woodDark} rx="1" />
      <rect x="69" y="15" width="62" height="50" fill={wood} />
      <rect x="71" y="17" width="58" height="47" fill="url(#sky)" />
      <g clipPath="url(#winClip)">
        {night ? (
          <>
            <circle cx="118" cy="28" r="5" fill="#f4eecb" />
            <circle cx="115.5" cy="26.5" r="4" fill="url(#sky)" />
            {[[78, 24], [90, 21], [100, 27], [110, 23], [84, 33], [124, 34]].map(([cx, cy], i) => (
              <rect key={i} className="room-anim star" style={{ animationDelay: `${i * 0.5}s` }} x={cx} y={cy} width="1.4" height="1.4" fill="#fdfbe8" />
            ))}
          </>
        ) : (
          <>
            <circle cx="120" cy="26" r="4.5" fill="#fff3c4" opacity="0.9" />
            <g className="room-anim cloud">
              <ellipse cx="88" cy="27" rx="8" ry="3.1" fill="rgba(255,255,255,.85)" />
              <ellipse cx="93" cy="25.6" rx="6" ry="2.8" fill="rgba(255,255,255,.85)" />
              <ellipse cx="83" cy="26" rx="5" ry="2.5" fill="rgba(255,255,255,.8)" />
            </g>
          </>
        )}
        {/* city skyline silhouette */}
        {[
          [71, 9, 22], [77, 7, 30], [83, 11, 18], [90, 8, 26], [97, 6, 34],
          [104, 10, 20], [111, 7, 29], [119, 9, 23], [126, 6, 31],
        ].map(([bx, bw, bh], i) => (
          <g key={i}>
            <rect x={bx} y={64 - bh} width={bw} height={bh} fill={night ? "#1b2238" : "#7d86a8"} opacity={night ? 1 : 0.8} />
            {/* lit windows */}
            {night &&
              Array.from({ length: Math.floor(bh / 5) }, (_, r) => (
                <rect
                  key={r}
                  className={r % 3 === 0 ? "room-anim bulb" : ""}
                  style={r % 3 === 0 ? { animationDelay: `${(i + r) * 0.4}s` } : undefined}
                  x={bx + 1.5}
                  y={64 - bh + 3 + r * 4.5}
                  width="1.5"
                  height="1.5"
                  fill="#ffe39a"
                  opacity="0.9"
                />
              ))}
          </g>
        ))}
      </g>
      {/* mullions + blinds + sill */}
      <rect x="99" y="17" width="1.6" height="47" fill={woodDark} />
      <rect x="71" y="39" width="58" height="1.6" fill={woodDark} />
      {[18, 21, 24].map((y) => (
        <rect key={y} x="71" y={y} width="58" height="0.8" fill={woodDark} opacity="0.35" />
      ))}
      <rect x="66" y="64" width="68" height="3.5" fill={woodDark} />

      {/* small potted plants on the sill */}
      <g>
        <rect x="73" y="60" width="5" height="4" fill={theme.D} />
        <rect x="73.5" y="55" width="4" height="6" fill="#4f9a62" />
        <rect x="122" y="60" width="5" height="4" fill={theme.D} />
        <rect x="122.5" y="56" width="4" height="5" fill="#5cae70" />
      </g>

      {/* hanging plant by the window */}
      <g className="room-anim hang-sway">
        <rect x="58" y="0" width="0.8" height="8" fill={woodDark} opacity="0.6" />
        <rect x="55" y="8" width="7" height="4" fill={theme.D} />
        <rect x="56" y="12" width="1.4" height="9" fill="#3e7d4f" />
        <rect x="58.5" y="12" width="1.4" height="13" fill="#4f9a62" />
        <rect x="60" y="12" width="1.4" height="8" fill="#5cae70" />
      </g>

      {/* ===== LEFT: desk, monitor, lamp, chair ===== */}
      {/* wall shelf above desk */}
      <rect x="6" y="34" width="42" height="2.5" fill={wood} />
      {books(8, 27, 9)}
      <rect x="38" y="29" width="5" height="4" fill={theme.D} />
      <rect x="38.5" y="25" width="4" height="5" fill="#4f9a62" />

      {/* desk */}
      <rect x="2" y="84" width="60" height="4" fill={wood} />
      <rect x="4" y="88" width="3" height="19" fill={woodDark} />
      <rect x="55" y="88" width="3" height="19" fill={woodDark} />
      <rect x="40" y="88" width="18" height="14" fill={woodDark} opacity="0.5" />
      {/* monitor */}
      <rect x="12" y="64" width="28" height="18" fill="#2b2f3a" />
      <rect x="14" y="66" width="24" height="14" fill={night ? "#1d2740" : "#33506b"} />
      <rect x="6" y="62" width="40" height="24" fill="url(#screenGlow)" opacity={night ? 0.9 : 0.5} />
      <rect x="24.5" y="82" width="3" height="2" fill="#2b2f3a" />
      <rect x="20" y="84" width="12" height="1.2" fill="#23262f" />
      {/* keyboard + mug */}
      <rect x="16" y="85" width="18" height="3" fill="#3a3f4a" />
      <rect x="50" y="79" width="4" height="5" fill={theme.C} />
      <rect x="53.5" y="80" width="2" height="3" fill={theme.C} />
      {/* desk lamp */}
      <rect x="44" y="74" width="6" height="2" fill={woodDark} />
      <rect x="46" y="64" width="2" height="11" fill={woodDark} />
      <path d="M47 64 L54 70 L50 73 L44 67 Z" fill={night ? "#caa24a" : "#d6953a"} />
      {look.lampOn && <rect x="40" y="68" width="22" height="22" fill="url(#lampGlow)" />}
      {/* chair */}
      <rect x="22" y="92" width="16" height="4" fill={theme.D} />
      <rect x="22" y="80" width="4" height="14" fill={theme.D} />
      <rect x="28" y="96" width="2" height="10" fill="#2b2f3a" />
      <rect x="24" y="106" width="10" height="1.5" fill="#2b2f3a" />

      {/* ===== RIGHT: bookshelf, clock, picture ===== */}
      {/* wall clock */}
      <circle cx="150" cy="24" r="8" fill={night ? "#2c2740" : "#e7d8c4"} stroke={woodDark} strokeWidth="1.2" />
      <circle cx="150" cy="24" r="1" fill={woodDark} />
      <rect className="room-anim clock-hand" x="149.4" y="19" width="1.2" height="6" fill={woodDark} />
      <rect x="149.6" y="20.5" width="0.8" height="4.5" fill={theme.D} opacity="0.8" />

      {/* framed picture */}
      <rect x="132" y="44" width="14" height="12" fill={woodDark} />
      <rect x="133.5" y="45.5" width="11" height="9" fill={night ? "#2c3350" : "#cfe3d8"} />
      <rect x="136" y="50" width="3" height="4.5" fill={theme.C} opacity="0.85" />
      <rect x="140" y="48" width="3" height="6.5" fill={theme.D} opacity="0.85" />

      {/* tall bookshelf */}
      <rect x="152" y="40" width="44" height="67" fill={woodDark} />
      <rect x="154" y="42" width="40" height="63" fill={night ? "#3a2e36" : "#6b4526"} />
      {[42, 58, 74, 90].map((sy) => (
        <g key={sy}>
          <rect x="154" y={sy + 14} width="40" height="2" fill={woodDark} />
          {books(157, sy + 5, 14)}
        </g>
      ))}
      {/* plant on top of the shelf */}
      <rect x="168" y="33" width="9" height="7" fill={theme.D} />
      <rect x="168" y="33" width="9" height="2" fill={theme.C} />
      <g className="room-anim leaf-sway">
        <rect x="170" y="25" width="2" height="9" fill="#3e7d4f" />
        <rect x="167" y="24" width="4" height="5" fill="#4f9a62" />
        <rect x="173" y="22" width="4" height="6" fill="#5cae70" />
      </g>

      {/* ===== foreground: corner plant + dust ===== */}
      {!night &&
        [[60, 72], [108, 80], [50, 86], [120, 70]].map(([cx, cy], i) => (
          <rect key={i} className="room-anim mote" style={{ animationDelay: `${i * 1.4}s` }} x={cx} y={cy} width="1.1" height="1.1" fill="rgba(255,250,220,.7)" />
        ))}

      {/* big leafy plant, front-left corner */}
      <g>
        <rect x="2" y="112" width="18" height="20" fill={theme.D} />
        <rect x="2" y="112" width="18" height="4" fill={theme.C} />
        <g className="room-anim leaf-sway" style={{ transformOrigin: "11px 112px" }}>
          <rect x="10" y="96" width="3" height="18" fill="#3e7d4f" />
          <rect x="4" y="98" width="6" height="9" fill="#4f9a62" />
          <rect x="13" y="94" width="7" height="11" fill="#4f9a62" />
          <rect x="7" y="90" width="6" height="9" fill="#5cae70" />
          <rect x="14" y="100" width="5" height="8" fill="#5cae70" />
        </g>
      </g>

      {/* ---- rug + cushion under the companion ---- */}
      <ellipse cx="100" cy="122" rx="48" ry="10.5" fill={theme.C} opacity={night ? 0.5 : 0.8} />
      <ellipse cx="100" cy="122" rx="35" ry="7" fill={theme.L} opacity={night ? 0.45 : 0.72} />
      <ellipse cx="100" cy="122" rx="20" ry="3.6" fill={theme.D} opacity="0.5" />
      <ellipse cx="100" cy="115" rx="21" ry="6" fill={theme.D} opacity="0.9" />
    </svg>
  );
}
