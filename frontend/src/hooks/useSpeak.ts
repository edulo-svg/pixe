// Voice OUT. Wraps Web Speech SpeechSynthesis behind a stable interface so it
// can be swapped for a neural TTS later without touching the UI. Picks the most
// natural available voice and matches it to the companion's gender.

import { useCallback, useEffect, useRef, useState } from "react";
import type { Gender } from "../lib/types";

interface SpeakOptions {
  onStart?: () => void;
  onEnd?: () => void;
}

const FEMALE = /female|woman|zira|aria|jenny|jane|hazel|samantha|susan|linda|catherine|sonia|libby|michelle|emma|amber|ava/i;
const MALE = /male|\bman\b|david|mark|guy|george|daniel|james|ryan|brian|eric|aaron|christopher|roger|tony/i;
const NATURAL = /natural|neural|online|premium|enhanced|siri|google/i;

function pickVoice(voices: SpeechSynthesisVoice[], gender?: Gender): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const en = voices.filter((v) => /^en/i.test(v.lang));
  const pool = en.length ? en : voices;
  const want = gender === "male" ? MALE : gender === "female" ? FEMALE : null;
  const avoid = gender === "male" ? FEMALE : gender === "female" ? MALE : null;

  const score = (v: SpeechSynthesisVoice) => {
    let s = 0;
    if (NATURAL.test(v.name)) s += 5;
    if (want && want.test(v.name)) s += 4;
    if (avoid && avoid.test(v.name)) s -= 4;
    if (/en[-_]US/i.test(v.lang)) s += 1;
    if (/en[-_]GB/i.test(v.lang)) s += 0.5;
    return s;
  };
  return [...pool].sort((a, b) => score(b) - score(a))[0] ?? null;
}

export function useSpeak(gender?: Gender) {
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [speaking, setSpeaking] = useState(false);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    if (!supported) return;
    const pick = () => {
      voiceRef.current = pickVoice(window.speechSynthesis.getVoices(), gender);
    };
    pick();
    window.speechSynthesis.onvoiceschanged = pick;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [supported, gender]);

  const cancel = useCallback(() => {
    if (!supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* ignore */
    }
    setSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text: string, opts: SpeakOptions = {}) => {
      if (!supported || !text.trim()) {
        opts.onStart?.();
        opts.onEnd?.();
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        if (voiceRef.current) u.voice = voiceRef.current;
        // Warmer, less robotic than the old 1.12 pitch; gender nudges it.
        u.rate = 1.0;
        u.pitch = gender === "male" ? 0.9 : gender === "female" ? 1.06 : 1.0;
        u.onstart = () => {
          setSpeaking(true);
          opts.onStart?.();
        };
        u.onend = () => {
          setSpeaking(false);
          opts.onEnd?.();
        };
        u.onerror = () => {
          setSpeaking(false);
          opts.onEnd?.();
        };
        window.speechSynthesis.speak(u);
      } catch {
        opts.onEnd?.();
      }
    },
    [supported, gender]
  );

  useEffect(() => cancel, [cancel]);

  return { supported, speaking, speak, cancel };
}
