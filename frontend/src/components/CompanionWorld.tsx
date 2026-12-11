// The companion's world — this IS the app. No chat window, no history. The
// character lives in a room; you visit it. Tap to talk (voice-first); a small
// floating field is there if you'd rather type. Replies appear as a speech
// bubble that fades. Time of day and your absence shape how it greets you.

import { useEffect, useMemo, useRef, useState } from "react";
import { PixelFace } from "./PixelFace";
import { useChat } from "../hooks/useChat";
import { useAliveness } from "../hooks/useAliveness";
import { useSpeechInput } from "../hooks/useSpeechInput";
import { useWakeWord } from "../hooks/useWakeWord";
import { THEMES } from "../lib/theme";
import { deriveTheme } from "../lib/color";
import { getDaypart, worldLook, absence } from "../lib/world";
import { Room } from "./Room";
import type { Companion } from "../lib/types";

interface Props {
  companion: Companion;
  onUpdate: (patch: Partial<Companion>) => void;
  onLeave: () => void;
}

export function CompanionWorld({ companion, onUpdate, onLeave }: Props) {
  const theme = companion.accent ? deriveTheme(companion.accent) : THEMES[companion.theme];

  // Time of day, refreshed each minute so the room shifts as the evening comes.
  const [part, setPart] = useState(() => getDaypart());
  useEffect(() => {
    const iv = setInterval(() => setPart(getDaypart()), 60_000);
    return () => clearInterval(iv);
  }, []);
  const look = useMemo(() => worldLook(part), [part]);

  const [voiceOn, setVoiceOn] = useState(true);
  const [smarter] = useState(false);
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState("");
  const [awake, setAwake] = useState(!look.night); // dozing at night until visited
  const [handsFree, setHandsFree] = useState(
    () => typeof localStorage !== "undefined" && localStorage.getItem("pixe:handsfree") === "1"
  );
  const greeted = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { messages, status, error, send, clearError } = useChat({
    companion,
    voiceOn,
    smarter,
    onMemory: onUpdate,
  });

  const sleeping = !awake && status === "idle";

  const { listening: micListening, start: startMic, supported: micSupported } = useSpeechInput({
    onResult: (t) => send(t),
    onError: () => {},
  });

  // Hands-free conversation: say "Hi, <name>" to open a session, then talk
  // freely until ~5s of silence closes it.
  const { supported: wakeSupported, attentive, error: wakeError, wake } = useWakeWord({
    name: companion.name,
    enabled: handsFree,
    active: status === "idle" && !typing,
    onCommand: (t) => {
      setAwake(true);
      send(t);
    },
    onWake: () => {
      setAwake(true);
      pingChime(true);
    },
    onSleep: () => pingChime(false),
  });
  const listening = micListening || (attentive && status === "idle");

  // Aliveness: blink, glance around, react to taps, follow the cursor, and shift
  // posture for listening/thinking/talking.
  const aliveStatus =
    status === "thinking" ? "thinking" : status === "talking" ? "talking" : listening ? "listening" : "idle";
  const { frame, body, setMouseGaze, poke } = useAliveness({
    status: aliveStatus,
    night: look.night,
    asleep: sleeping,
  });

  // Cursor awareness — the eyes follow the pointer when it's near the companion.
  const charRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const el = charRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      if (Math.hypot(dx, dy) > r.width * 1.7) {
        setMouseGaze(null);
        return;
      }
      const clamp = (n: number) => Math.max(-1, Math.min(1, n));
      setMouseGaze({ x: clamp(dx / (r.width * 0.8)), y: clamp(dy / (r.height * 0.8)) });
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [setMouseGaze]);

  const toggleHandsFree = () =>
    setHandsFree((on) => {
      const next = !on;
      try {
        localStorage.setItem("pixe:handsfree", next ? "1" : "0");
      } catch {
        /* ignore */
      }
      return next;
    });

  // The one line currently "on screen", as an ephemeral bubble.
  const [bubble, setBubble] = useState<string | null>(null);
  useEffect(() => {
    const last = [...messages].reverse().find((m) => m.role === "assistant" && !m.hidden);
    if (last) setBubble(last.content);
  }, [messages]);
  useEffect(() => {
    if (!bubble || status === "talking") return;
    const t = setTimeout(() => setBubble(null), 6000);
    return () => clearTimeout(t);
  }, [bubble, status]);

  // Build a time + absence aware first hello.
  const greet = () => {
    if (greeted.current) return;
    greeted.current = true;
    const { returning, longGone } = absence(companion.lastSeen);
    const ctx = companion.summary
      ? longGone
        ? `It has been a long while since you last spoke.`
        : returning
        ? `The user is back after some time away.`
        : `Picking up shortly after you last spoke.`
      : `You and the user are meeting for the very first time.`;
    send(
      `(${companion.name} ${sleeping ? "wakes up and " : ""}notices the user and greets them warmly in one short, natural ${look.greeting} line. ${ctx} Do not mention the time of day unless it feels natural.)`,
      { hidden: true }
    );
  };

  // Greet on arrival — unless the companion is asleep (then it waits to be woken).
  useEffect(() => {
    if (greeted.current || sleeping) return;
    const t = setTimeout(greet, 500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleTap = () => {
    poke(); // pet reaction (smile / dizzy), independent of what the tap triggers
    if (sleeping) {
      setAwake(true);
      setTimeout(greet, 250);
      return;
    }
    if (typing) return;
    if (handsFree) {
      wake(); // hands-free: tapping opens a session, same as saying the name
      return;
    }
    startMic(); // press to talk
  };

  const sendTyped = () => {
    const v = input.trim();
    if (!v) return;
    setInput("");
    setTyping(false);
    setAwake(true);
    send(v);
  };

  const openType = () => {
    setAwake(true);
    setTyping(true);
    setTimeout(() => inputRef.current?.focus(), 30);
  };

  const hint = sleeping
    ? "tap to wake"
    : status === "thinking"
    ? "thinking…"
    : status === "talking"
    ? "speaking…"
    : attentive
    ? "listening… just talk"
    : micListening
    ? "listening…"
    : handsFree && wakeError === "mic-blocked"
    ? "allow microphone to use hands-free"
    : handsFree
    ? `say "Hi, ${companion.name}"`
    : "tap to talk";

  return (
    <div className={"world" + (look.night ? " world--night" : "")}>
      <Room look={look} theme={theme} />
      <div className="world__wash" style={{ background: look.ambient }} aria-hidden="true" />

      {/* minimal, unobtrusive controls */}
      <div className="world__top">
        <span className="world__name">{(companion.name || "PIXE").toUpperCase()}</span>
        <div className="world__tools">
          {wakeSupported && (
            <button
              className={"iconbtn" + (handsFree ? " is-on" : "")}
              onClick={toggleHandsFree}
              aria-pressed={handsFree}
              aria-label={handsFree ? "Hands-free on" : "Hands-free off"}
              title={handsFree ? `Hands-free on — just say "${companion.name}"` : "Hands-free (say the name to talk)"}
            >
              <WakeIcon />
            </button>
          )}
          <button
            className="iconbtn"
            onClick={() => setVoiceOn((v) => !v)}
            aria-label={voiceOn ? "Mute voice" : "Unmute voice"}
            title={voiceOn ? "Voice on" : "Voice off"}
          >
            {voiceOn ? <SpeakerOn /> : <SpeakerOff />}
          </button>
          <button className="iconbtn" onClick={onLeave} aria-label="Leave" title="Leave">
            <DoorIcon />
          </button>
        </div>
      </div>

      {/* the companion */}
      <div className="world__char" ref={charRef}>
        {bubble && status !== "thinking" && (
          <div className="say" key={bubble}>
            {bubble}
          </div>
        )}
        {status === "thinking" && (
          <div className="say say--dots">
            <Dots />
          </div>
        )}
        {sleeping && <div className="zzz" aria-hidden="true">z z Z</div>}
        {attentive && <span className="world__ping" aria-hidden="true" />}

        <button
          className={"world__face body--" + body + (listening ? " is-listening" : "")}
          onClick={handleTap}
          aria-label={sleeping ? `Wake ${companion.name}` : `Talk to ${companion.name}`}
        >
          <PixelFace theme={theme} design={companion.design} frame={frame} size={200} />
          {listening && (
            <span className="world__wave" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <span key={i} style={{ animationDelay: `${i * 0.1}s` }} />
              ))}
            </span>
          )}
        </button>
      </div>

      {/* bottom: hint + a quiet way to type instead of talk */}
      <div className="world__base">
        {error ? (
          <button className="world__err" onClick={clearError}>
            {error}
          </button>
        ) : typing ? (
          <div className="typebar">
            <input
              ref={inputRef}
              className="typebar__field"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") sendTyped();
                if (e.key === "Escape") setTyping(false);
              }}
              onBlur={() => !input && setTyping(false)}
              placeholder={`say something to ${companion.name}…`}
            />
            <button className="typebar__send" onClick={sendTyped} aria-label="Send">
              <SendIcon />
            </button>
          </div>
        ) : (
          <div className="world__hintrow">
            <span className="world__hint">{hint}</span>
            <button
              className="world__type"
              onClick={openType}
              aria-label="Type instead"
              title={micSupported ? "Type instead" : "Type"}
            >
              <KeyboardIcon />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// A short two-note chime. Rising = "I'm listening" (wake); falling = "going to
// sleep". Like Siri's start/stop tones.
function pingChime(up = true) {
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    const g = ctx.createGain();
    g.connect(ctx.destination);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(up ? 0.16 : 0.1, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    const o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.setValueAtTime(up ? 660 : 760, now);
    o.frequency.setValueAtTime(up ? 990 : 520, now + 0.1);
    o.connect(g);
    o.start(now);
    o.stop(now + 0.34);
    o.onended = () => ctx.close();
  } catch {
    /* audio not available — visual ping still shows */
  }
}

/* --- tiny inline icons (no emoji, retro-clean) --- */
function WakeIcon() {
  // a mic with sound waves — "say my name"
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </svg>
  );
}
function SpeakerOn() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 9v6h4l5 5V4L8 9H4zm12 3a4 4 0 0 0-2-3.5v7A4 4 0 0 0 16 12z" />
    </svg>
  );
}
function SpeakerOff() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M4 9v6h4l5 5V4L8 9H4z" />
      <path d="M16 8l5 5m0-5l-5 5" stroke="currentColor" strokeWidth="2" fill="none" />
    </svg>
  );
}
function DoorIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14 3H6v18h8M14 3v18M14 3l5 0v18h-5M10 12h.01" />
    </svg>
  );
}
function KeyboardIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 6h18v12H3V6zm2 2v2h2V8H5zm4 0v2h2V8H9zm4 0v2h2V8h-2zm4 0v2h2V8h-2zM5 12v2h2v-2H5zm4 0v2h6v-2H9zm8 0v2h2v-2h-2z" />
    </svg>
  );
}
function SendIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
      <path d="M3 20l18-8L3 4v6l12 2-12 2z" />
    </svg>
  );
}
function Dots() {
  return (
    <span className="dots" aria-label="thinking">
      <span /> <span /> <span />
    </span>
  );
}
