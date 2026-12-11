// Hands-free conversation, like talking to a person. Say "Hi, <name>" once to
// WAKE him and open a session; after that you just talk back and forth with no
// keyword. If you go quiet for ~5s when it's your turn, the session closes and
// he sleeps — say "Hi, <name>" again to start a new one.
//
// A continuous SpeechRecognition does the listening, with a watchdog that keeps
// it alive across the browser's frequent auto-stops, and mic-permission errors
// surfaced so the UI can explain.

import { useEffect, useRef, useState } from "react";

const SLEEP_MS = 5000; // silence before the session closes

interface Args {
  name: string;
  enabled: boolean;
  /** OK to listen right now (idle, not thinking/talking/typing). */
  active: boolean;
  onCommand: (text: string) => void;
  /** Session just opened (heard the wake phrase). */
  onWake?: () => void;
  /** Session closed after silence. */
  onSleep?: () => void;
}

export type WakeError = "" | "mic-blocked";

export function useWakeWord({ name, enabled, active, onCommand, onWake, onSleep }: Args) {
  const SR =
    typeof window !== "undefined"
      ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      : null;
  const supported = !!SR;
  const [attentive, setAttentive] = useState(false); // session open?
  const [error, setError] = useState<WakeError>("");

  const recRef = useRef<any>(null);
  const runningRef = useRef(false);
  const shouldRunRef = useRef(false);
  const sessionRef = useRef(false);
  const sleepTimer = useRef<number | undefined>(undefined);

  const onCommandRef = useRef(onCommand);
  onCommandRef.current = onCommand;
  const onWakeRef = useRef(onWake);
  onWakeRef.current = onWake;
  const onSleepRef = useRef(onSleep);
  onSleepRef.current = onSleep;
  const nameRef = useRef(name);
  nameRef.current = name;

  const clearSleep = () => {
    if (sleepTimer.current) clearTimeout(sleepTimer.current);
  };
  const openSession = () => {
    sessionRef.current = true;
    setAttentive(true);
    onWakeRef.current?.();
  };
  const closeSession = () => {
    if (!sessionRef.current) return;
    sessionRef.current = false;
    setAttentive(false);
    clearSleep();
    onSleepRef.current?.();
  };

  const handle = (text: string) => {
    const t = text.trim();
    if (!t) return;

    // Session open → talk freely, no keyword.
    if (sessionRef.current) {
      clearSleep();
      onCommandRef.current(t);
      return;
    }

    // Sleeping → only the wake phrase "hi <name>" (bare name as a fallback).
    const nm = nameRef.current.trim();
    if (!nm) return;
    const esc = nm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const greeting = new RegExp(`\\b(?:hi|high|hey|heyy|hello|hallo|yo|hola)\\b[\\s,]*${esc}`, "i");
    const bare = new RegExp(`\\b${esc}\\b`, "i");
    const m = greeting.exec(t) || bare.exec(t);
    if (!m) return;

    openSession();
    const after = t.slice(m.index + m[0].length).replace(/^[\s,.:;!?'"-]+/, "").trim();
    if (after.length >= 2) onCommandRef.current(after); // wake + first message in one breath
  };

  // Build the recogniser once.
  useEffect(() => {
    if (!supported) return;
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onstart = () => {
      runningRef.current = true;
    };
    rec.onend = () => {
      runningRef.current = false;
      if (shouldRunRef.current) {
        try {
          rec.start();
        } catch {
          /* watchdog will retry */
        }
      }
    };
    rec.onerror = (e: any) => {
      if (e?.error === "not-allowed" || e?.error === "service-not-allowed") {
        setError("mic-blocked");
        shouldRunRef.current = false;
      }
    };
    rec.onresult = (ev: any) => {
      const last = ev.results[ev.results.length - 1];
      if (last && last.isFinal) handle(last[0].transcript);
    };
    recRef.current = rec;

    const watchdog = window.setInterval(() => {
      if (shouldRunRef.current && !runningRef.current) {
        try {
          rec.start();
        } catch {
          /* already starting */
        }
      }
    }, 2500);

    return () => {
      shouldRunRef.current = false;
      clearInterval(watchdog);
      clearSleep();
      try {
        rec.stop();
      } catch {
        /* ignore */
      }
      recRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supported]);

  // Start/stop listening with enabled + active.
  useEffect(() => {
    const rec = recRef.current;
    if (!rec) return;
    const shouldRun = enabled && active && error !== "mic-blocked";
    shouldRunRef.current = shouldRun;
    if (shouldRun && !runningRef.current) {
      try {
        rec.start();
      } catch {
        /* already starting */
      }
    } else if (!shouldRun && runningRef.current) {
      try {
        rec.stop();
      } catch {
        /* ignore */
      }
    }
    if (!enabled) closeSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, active, error]);

  // While a session is open and it's the user's turn (idle), run the 5s sleep
  // countdown. It resets whenever he replies (active flips off then on again).
  useEffect(() => {
    clearSleep();
    if (enabled && active && attentive) {
      sleepTimer.current = window.setTimeout(closeSession, SLEEP_MS);
    }
    return clearSleep;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, active, attentive]);

  useEffect(() => {
    if (enabled) setError("");
  }, [enabled]);

  /** Manually open a session (e.g. tapping the character in hands-free mode). */
  const wake = () => {
    if (enabled && !sessionRef.current) openSession();
  };

  return { supported, attentive, error, wake };
}
