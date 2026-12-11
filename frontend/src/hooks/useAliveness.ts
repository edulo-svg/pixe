// The aliveness engine. Instead of one looping animation, the companion lives:
// it blinks, glances around, smiles, yawns at night, follows your cursor, reacts
// to taps, and shifts posture for listening/thinking/talking. Everything is
// weighted-random and eased, pauses when the tab is hidden, and respects
// prefers-reduced-motion. Output is a FaceFrame + a body-motion class.

import { useEffect, useMemo, useRef, useState } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import type { FaceFrame, EyeState, MouthState } from "../lib/face";

export type AliveStatus = "idle" | "listening" | "thinking" | "talking";
export type BodyMotion = "rest" | "lean" | "think" | "talk" | "dizzy" | "bounce";

interface Args {
  status: AliveStatus;
  night: boolean;
  /** Companion is dozing (e.g. night, not yet visited). */
  asleep?: boolean;
}

interface Behavior {
  eyes?: EyeState;
  mouth?: MouthState;
  gaze?: { x: number; y: number };
  body?: BodyMotion;
  hold: number; // ms to hold the pose
}

// Weighted idle behaviours. Looks are common; yawns rare.
const IDLE_BEHAVIORS: Array<{ weight: number; make: (night: boolean) => Behavior }> = [
  { weight: 22, make: () => ({ gaze: { x: -1, y: 0 }, hold: 1400 }) }, // look left
  { weight: 22, make: () => ({ gaze: { x: 1, y: 0 }, hold: 1400 }) }, // look right
  { weight: 12, make: () => ({ gaze: { x: 0, y: -1 }, hold: 1300 }) }, // glance up / to the window
  { weight: 10, make: () => ({ gaze: { x: -1, y: -1 }, body: "rest", hold: 1500 }) }, // window
  { weight: 8, make: () => ({ eyes: "closed", mouth: "smile", hold: 1100 }) }, // little smile
  { weight: 7, make: () => ({ eyes: "closed", hold: 700 }) }, // close eyes a beat
  { weight: 6, make: () => ({ body: "bounce", hold: 900 }) }, // tiny bounce
  { weight: 5, make: () => ({ gaze: { x: 0.4, y: 0.6 }, hold: 1200 }) }, // look down, thoughtful
  {
    weight: 6,
    make: (night) =>
      night ? { eyes: "sleepy", mouth: "yawn", hold: 1600 } : { eyes: "wide", hold: 900 },
  },
];

function pickBehavior(night: boolean): Behavior {
  const total = IDLE_BEHAVIORS.reduce((s, b) => s + b.weight, 0);
  let r = Math.random() * total;
  for (const b of IDLE_BEHAVIORS) {
    if ((r -= b.weight) <= 0) return b.make(night);
  }
  return IDLE_BEHAVIORS[0].make(night);
}

export function useAliveness({ status, night, asleep }: Args) {
  const reduced = usePrefersReducedMotion();

  const [blink, setBlink] = useState(false);
  const [behavior, setBehavior] = useState<Behavior | null>(null);
  const [mood, setMood] = useState<"smile" | "dizzy" | null>(null);
  const [talkOpen, setTalkOpen] = useState(false);
  const [mouseGaze, setMouseGazeState] = useState<{ x: number; y: number } | null>(null);
  const [hidden, setHidden] = useState(false);

  const tapCount = useRef(0);
  const tapTimer = useRef<number | undefined>(undefined);
  const moodTimer = useRef<number | undefined>(undefined);
  const mouseTimer = useRef<number | undefined>(undefined);

  const frozen = reduced || hidden;

  // pause behaviours when the tab is hidden
  useEffect(() => {
    const onVis = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // natural blink, 2–7s
  useEffect(() => {
    if (frozen || asleep) {
      setBlink(false);
      return;
    }
    let t1: number;
    let t2: number;
    const loop = () => {
      t1 = window.setTimeout(() => {
        setBlink(true);
        t2 = window.setTimeout(() => setBlink(false), 130);
        loop();
      }, 2000 + Math.random() * 5000);
    };
    loop();
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [frozen, asleep]);

  // idle behaviour scheduler — only while genuinely idle
  useEffect(() => {
    if (frozen || asleep || status !== "idle") {
      setBehavior(null);
      return;
    }
    let gap: number;
    let clear: number;
    const loop = () => {
      gap = window.setTimeout(() => {
        const b = pickBehavior(night);
        setBehavior(b);
        clear = window.setTimeout(() => setBehavior(null), b.hold);
        loop();
      }, 2600 + Math.random() * 5200);
    };
    loop();
    return () => {
      clearTimeout(gap);
      clearTimeout(clear);
      setBehavior(null);
    };
  }, [frozen, asleep, status, night]);

  // mouth flap while talking
  useEffect(() => {
    if (status !== "talking") {
      setTalkOpen(false);
      return;
    }
    if (reduced) {
      setTalkOpen(true);
      return;
    }
    const iv = window.setInterval(() => setTalkOpen((o) => !o), 140 + Math.random() * 60);
    return () => clearInterval(iv);
  }, [status, reduced]);

  // a settled mouse gaze auto-expires so the companion drifts back to living
  const setMouseGaze = (g: { x: number; y: number } | null) => {
    setMouseGazeState(g);
    if (mouseTimer.current) clearTimeout(mouseTimer.current);
    if (g) mouseTimer.current = window.setTimeout(() => setMouseGazeState(null), 2600);
  };

  // tap reactions
  const poke = () => {
    if (frozen) return;
    tapCount.current += 1;
    if (tapTimer.current) clearTimeout(tapTimer.current);
    const n = tapCount.current;
    if (moodTimer.current) clearTimeout(moodTimer.current);
    if (n >= 3) {
      setMood("dizzy");
      moodTimer.current = window.setTimeout(() => setMood("smile"), 1100);
      window.setTimeout(() => setMood(null), 1900);
    } else {
      setMood("smile");
      moodTimer.current = window.setTimeout(() => setMood(null), 1200);
    }
    tapTimer.current = window.setTimeout(() => (tapCount.current = 0), 900);
  };

  // compose the final frame + body motion from all the layers
  const { frame, body } = useMemo<{ frame: FaceFrame; body: BodyMotion }>(() => {
    let eyes: EyeState = "base";
    let mouth: MouthState = "base";
    let gaze = { x: 0, y: 0 };
    let bod: BodyMotion = "rest";

    if (asleep) {
      return { frame: { eyes: "closed", mouth: "base", gaze }, body: "rest" };
    }

    // idle micro-behaviour
    if (status === "idle" && behavior) {
      if (behavior.eyes) eyes = behavior.eyes;
      if (behavior.mouth) mouth = behavior.mouth;
      if (behavior.gaze) gaze = behavior.gaze;
      if (behavior.body) bod = behavior.body;
    }
    // cursor awareness wins over random looks while idle
    if (status === "idle" && mouseGaze && !frozen) {
      eyes = "open";
      gaze = mouseGaze;
    }

    // status posture
    if (status === "listening") {
      eyes = "wide";
      mouth = "base";
      gaze = { x: 0, y: 0 };
      bod = "lean";
    } else if (status === "thinking") {
      eyes = "open";
      gaze = { x: 0.3, y: -1 };
      mouth = "base";
      bod = "think";
    } else if (status === "talking") {
      mouth = talkOpen ? "talk" : "base";
      if (eyes === "wide") eyes = "base";
      bod = "talk";
    }

    // tap mood overlays (not while actively listening)
    if (mood && status !== "listening") {
      if (mood === "smile") {
        eyes = "closed";
        mouth = "smile";
      } else {
        eyes = "open";
        mouth = "o";
        gaze = { x: 0, y: 0 };
        bod = "dizzy";
      }
    }

    // blink last
    if (blink && eyes !== "closed") eyes = "closed";

    return { frame: { eyes, mouth, gaze }, body: bod };
  }, [status, behavior, mouseGaze, mood, talkOpen, blink, asleep, frozen]);

  return { frame, body, setMouseGaze, poke };
}
