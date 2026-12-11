// Voice IN. Press-to-talk wrapper around the Web Speech SpeechRecognition API,
// behind a stable interface so a server STT (e.g. Whisper) can replace it later.

import { useCallback, useEffect, useRef, useState } from "react";

interface Options {
  onResult: (transcript: string) => void;
  onError?: (message: string) => void;
}

export function useSpeechInput({ onResult, onError }: Options) {
  const SR =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : undefined;
  const supported = Boolean(SR);

  const [listening, setListening] = useState(false);
  const recogRef = useRef<SpeechRecognition | null>(null);
  // Keep latest callbacks without re-creating the recognizer.
  const cbRef = useRef({ onResult, onError });
  cbRef.current = { onResult, onError };

  const stop = useCallback(() => {
    recogRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    if (!SR) {
      cbRef.current.onError?.("Voice input isn't supported in this browser — type instead.");
      return;
    }
    if (recogRef.current) {
      // Already listening: toggle off.
      recogRef.current.stop();
      return;
    }
    const r = new SR();
    recogRef.current = r;
    r.lang = "en-US";
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onstart = () => setListening(true);
    r.onerror = (ev: any) => {
      if (ev?.error && ev.error !== "aborted" && ev.error !== "no-speech") {
        cbRef.current.onError?.("Couldn't hear that — try again or type.");
      }
    };
    r.onend = () => {
      setListening(false);
      recogRef.current = null;
    };
    r.onresult = (ev: any) => {
      const said = ev?.results?.[0]?.[0]?.transcript ?? "";
      if (said.trim()) cbRef.current.onResult(said.trim());
    };
    try {
      r.start();
    } catch {
      recogRef.current = null;
      setListening(false);
    }
  }, [SR]);

  useEffect(() => {
    return () => {
      try {
        recogRef.current?.abort();
      } catch {
        /* ignore */
      }
    };
  }, []);

  return { supported, listening, start, stop };
}
