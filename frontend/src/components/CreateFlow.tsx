// 3-step creation: name -> gender (drives voice) -> design your friend.
// The design step is a full character builder (colour control + part styles)
// plus a free-paint canvas, with a live, animated preview.

import { useMemo, useState } from "react";
import { PixelFace } from "./PixelFace";
import { PixelEditor } from "./PixelEditor";
import { PixGlyph } from "./PixGlyph";
import { useFace } from "../hooks/useFace";
import { useSpeak } from "../hooks/useSpeak";
import { THEMES, screenBg } from "../lib/theme";
import { deriveTheme, lighten, darken, clampHex } from "../lib/color";
import {
  defaultDesign,
  newCompanion,
  type CharacterDesign,
  type Companion,
  type Gender,
  type EyeStyle,
  type MouthStyle,
} from "../lib/types";

interface Props {
  onDone: (companion: Companion) => void;
  onBack?: () => void;
}

const PAINT_SWATCHES = [
  "#46d3bd", "#ef8067", "#8b7be8", "#f0b24a", "#5cae70", "#e76a63",
  "#f4cba4", "#3a2c22", "#ffffff", "#0a0f1f",
];

export function CreateFlow({ onDone, onBack }: Props) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [gender, setGender] = useState<Gender>("female");
  const [design, setDesign] = useState<CharacterDesign>(() => defaultDesign());
  const [tab, setTab] = useState<"build" | "paint">("build");
  const [paintColor, setPaintColor] = useState("#46d3bd");
  const [erasing, setErasing] = useState(false);

  const accent = design.colors.C;
  const theme = useMemo(() => deriveTheme(accent), [accent]);
  const { eyesOpen } = useFace(false);
  const { speak } = useSpeak(gender);

  // --- design mutations ---
  const setColor = (part: keyof CharacterDesign["colors"], hex: string) =>
    setDesign((d) => {
      const v = clampHex(hex);
      const colors = { ...d.colors, [part]: v };
      if (part === "C") {
        colors.L = lighten(v, 0.2);
        colors.D = darken(v, 0.24);
      }
      return { ...d, colors };
    });

  const setEyeStyle = (eyeStyle: EyeStyle) => setDesign((d) => ({ ...d, eyeStyle }));
  const setMouthStyle = (mouthStyle: MouthStyle) => setDesign((d) => ({ ...d, mouthStyle }));

  const applyPreset = (hex: string) => setColor("C", hex);

  const paintCell = (x: number, y: number) =>
    setDesign((d) => {
      const overlay = { ...d.overlay };
      if (erasing) delete overlay[`${x},${y}`];
      else overlay[`${x},${y}`] = clampHex(paintColor);
      return { ...d, overlay };
    });

  // Wipe to an empty grid so you can draw a character from scratch.
  const clearCanvas = () => setDesign((d) => ({ ...d, overlay: {}, blank: true }));
  // Bring the default animated base back.
  const resetCanvas = () => setDesign((d) => ({ ...d, overlay: {}, blank: false }));

  const bringToLife = () => onDone(newCompanion({ name, gender, design, accent }));

  return (
    <div className="create">
      <header className="create__brand">
        <PixGlyph size={22} />
        <span className="logo-word">PIXE</span>
        {onBack && (
          <button className="create__exit" onClick={onBack} aria-label="Back to start">
            ✕
          </button>
        )}
      </header>

      {/* live preview / paint canvas */}
      <div className="create__preview">
        <span
          className="create__glow"
          style={{ background: `radial-gradient(circle, ${theme.glow}, transparent 68%)` }}
        />
        <div className="create__stage" style={{ background: screenBg(theme) }}>
          {step === 2 && tab === "paint" ? (
            <PixelEditor design={design} color={paintColor} erasing={erasing} onPaint={paintCell} />
          ) : (
            <PixelFace theme={theme} design={design} eyesOpen={eyesOpen} mouthOpen={false} size={200} />
          )}
        </div>
      </div>

      {/* STEP 1 — name */}
      {step === 0 && (
        <section className="create__step">
          <StepLabel label="STEP 1 / 3" title="What's their name?" />
          <input
            className="field"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Pix, Nova, Kit…"
            maxLength={18}
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && name.trim() && setStep(1)}
          />
          <div className="create__nav">
            <PrimaryBtn theme={theme} disabled={!name.trim()} onClick={() => setStep(1)}>
              Continue
            </PrimaryBtn>
          </div>
        </section>
      )}

      {/* STEP 2 — gender (voice) */}
      {step === 1 && (
        <section className="create__step">
          <StepLabel label="STEP 2 / 3" title="Voice & gender" />
          <div className="gender-grid">
            {(["female", "male"] as Gender[]).map((g) => (
              <button
                key={g}
                className={"gender" + (gender === g ? " is-active" : "")}
                style={gender === g ? { borderColor: theme.C } : undefined}
                onClick={() => setGender(g)}
                aria-pressed={gender === g}
              >
                <span className="gender__name">{g === "female" ? "Female" : "Male"}</span>
                <span className="gender__sub">{g === "female" ? "Softer, higher voice" : "Deeper voice"}</span>
              </button>
            ))}
          </div>
          <button
            className="hear"
            onClick={() => speak(`Hi, I'm ${name || "Pix"}. Nice to meet you.`)}
          >
            ▶ Hear the voice
          </button>
          <div className="create__nav">
            <GhostBtn onClick={() => setStep(0)} aria-label="Back">←</GhostBtn>
            <PrimaryBtn theme={theme} onClick={() => setStep(2)}>
              Continue
            </PrimaryBtn>
          </div>
        </section>
      )}

      {/* STEP 3 — design */}
      {step === 2 && (
        <section className="create__step">
          <StepLabel label="STEP 3 / 3" title="Design your friend" />

          <div className="seg seg--tabs">
            <button className={tab === "build" ? "is-active" : ""} onClick={() => setTab("build")}>
              Build
            </button>
            <button className={tab === "paint" ? "is-active" : ""} onClick={() => setTab("paint")}>
              Paint
            </button>
          </div>

          {tab === "build" ? (
            <div className="builder">
              <div className="palette-row">
                {Object.values(THEMES).map((t) => (
                  <button
                    key={t.name}
                    className="palette-dot"
                    style={{ background: t.C, outlineColor: accent === t.C ? t.C : "transparent" }}
                    onClick={() => applyPreset(t.C)}
                    aria-label={`${t.name} palette`}
                  />
                ))}
              </div>

              <div className="cfields">
                <ColorField label="Body" value={design.colors.C} onChange={(v) => setColor("C", v)} />
                <ColorField label="Skin" value={design.colors.skin} onChange={(v) => setColor("skin", v)} />
                <ColorField label="Eyes" value={design.colors.eyes} onChange={(v) => setColor("eyes", v)} />
                <ColorField label="Mouth" value={design.colors.mouth} onChange={(v) => setColor("mouth", v)} />
              </div>

              <Segmented
                label="Eyes"
                value={design.eyeStyle}
                options={[["open", "Open"], ["dot", "Dot"], ["sleepy", "Sleepy"]]}
                onChange={(v) => setEyeStyle(v as EyeStyle)}
              />
              <Segmented
                label="Mouth"
                value={design.mouthStyle}
                options={[["smile", "Smile"], ["small", "Small"], ["neutral", "Flat"]]}
                onChange={(v) => setMouthStyle(v as MouthStyle)}
              />
            </div>
          ) : (
            <div className="paint-tools">
              <div className="swatches">
                {PAINT_SWATCHES.map((c) => (
                  <button
                    key={c}
                    className={"swatch-mini" + (!erasing && paintColor === c ? " is-active" : "")}
                    style={{ background: c }}
                    onClick={() => { setPaintColor(c); setErasing(false); }}
                    aria-label={`paint ${c}`}
                  />
                ))}
                <label className="swatch-mini swatch-mini--pick" style={{ background: paintColor }}>
                  <input
                    type="color"
                    value={paintColor}
                    onChange={(e) => { setPaintColor(e.target.value); setErasing(false); }}
                  />
                  +
                </label>
              </div>
              <div className="paint-actions">
                <button className={"chip2" + (erasing ? " is-active" : "")} onClick={() => setErasing((e) => !e)}>
                  Eraser
                </button>
                <button className="chip2" onClick={clearCanvas}>Clear canvas</button>
                <button className="chip2" onClick={resetCanvas}>Reset</button>
              </div>
              <p className="paint-hint">
                {design.blank
                  ? "Blank canvas — draw your character from scratch."
                  : "Tip: “Clear canvas” empties the grid so you can draw from zero."}
              </p>
            </div>
          )}

          <div className="create__nav">
            <GhostBtn onClick={() => setStep(1)} aria-label="Back">←</GhostBtn>
            <PrimaryBtn theme={theme} onClick={bringToLife}>
              Bring to life
            </PrimaryBtn>
          </div>
        </section>
      )}
    </div>
  );
}

function StepLabel({ label, title }: { label: string; title: string }) {
  return (
    <div className="step-head">
      <div className="eyebrow">{label}</div>
      <h2 className="step-head__title">{title}</h2>
    </div>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="cfield">
      <span className="cfield__swatch" style={{ background: value }}>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} />
      </span>
      <span className="cfield__label">{label}</span>
    </label>
  );
}

function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: [string, string][];
  onChange: (v: string) => void;
}) {
  return (
    <div className="seg-row">
      <span className="seg-row__label">{label}</span>
      <div className="seg">
        {options.map(([val, text]) => (
          <button key={val} className={value === val ? "is-active" : ""} onClick={() => onChange(val)}>
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function PrimaryBtn({
  children,
  onClick,
  disabled,
  theme,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  theme: { L: string; C: string; glow: string };
}) {
  return (
    <button
      className="btn btn--primary"
      onClick={onClick}
      disabled={disabled}
      style={
        disabled
          ? undefined
          : {
              background: `linear-gradient(160deg, ${theme.L}, ${theme.C})`,
              boxShadow: `0 8px 22px -8px ${theme.glow}`,
            }
      }
    >
      {children}
    </button>
  );
}

function GhostBtn(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className="btn btn--ghost btn--icon" {...props} />;
}
