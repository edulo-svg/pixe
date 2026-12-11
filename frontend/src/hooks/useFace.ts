// Drives the character's "always alive" micro-motion: natural blinking, plus
// mouth open/close while talking. Honours prefers-reduced-motion.

import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

export function useFace(talking: boolean) {
  const reduced = usePrefersReducedMotion();
  const [eyesOpen, setEyesOpen] = useState(true);
  const [mouthOpen, setMouthOpen] = useState(false);

  // Ambient blink every ~2.2–4.8s.
  useEffect(() => {
    if (reduced) {
      setEyesOpen(true);
      return;
    }
    let blinkTimer: number;
    let openTimer: number;
    const loop = () => {
      blinkTimer = window.setTimeout(() => {
        setEyesOpen(false);
        openTimer = window.setTimeout(() => setEyesOpen(true), 140);
        loop();
      }, 2200 + Math.random() * 2600);
    };
    loop();
    return () => {
      clearTimeout(blinkTimer);
      clearTimeout(openTimer);
    };
  }, [reduced]);

  // Mouth flaps while talking (~160ms). Static-open if reduced motion.
  useEffect(() => {
    if (!talking) {
      setMouthOpen(false);
      return;
    }
    if (reduced) {
      setMouthOpen(true);
      return;
    }
    const iv = window.setInterval(() => setMouthOpen((m) => !m), 160);
    return () => clearInterval(iv);
  }, [talking, reduced]);

  return { eyesOpen, mouthOpen };
}
