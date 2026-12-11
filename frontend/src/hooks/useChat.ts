// useChat — the conversation loop: holds the message window, talks to the
// backend, speaks replies, and folds conversation into long-term memory.

import { useCallback, useRef, useState } from "react";
import type { ChatMessage, Companion } from "../lib/types";
import { buildSystemPrompt } from "../lib/systemPrompt";
import { chat as chatApi } from "../lib/api";
import { refreshMemory, shouldRefreshMemory } from "../lib/memory";
import { useSpeak } from "./useSpeak";

export type ChatStatus = "idle" | "thinking" | "talking";

interface Args {
  companion: Companion;
  voiceOn: boolean;
  smarter: boolean;
  /** Persist memory updates back to the store. */
  onMemory: (patch: Partial<Companion>) => void;
}

export function useChat({ companion, voiceOn, smarter, onMemory }: Args) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [error, setError] = useState("");
  const { speak, speaking } = useSpeak(companion.gender);

  // Keep a live ref so async callbacks read fresh state.
  const messagesRef = useRef<ChatMessage[]>([]);
  messagesRef.current = messages;
  const companionRef = useRef(companion);
  companionRef.current = companion;
  const busy = useRef(false);

  const clearError = useCallback(() => setError(""), []);

  const send = useCallback(
    async (text: string, opts: { hidden?: boolean } = {}) => {
      const content = text.trim();
      if (!content || busy.current) return;
      busy.current = true;
      setError("");

      const userMsg: ChatMessage = { role: "user", content, hidden: opts.hidden };
      const next = [...messagesRef.current, userMsg];
      setMessages(next);
      setStatus("thinking");

      try {
        const reply = await chatApi({
          system: buildSystemPrompt(companionRef.current),
          messages: next.slice(-12),
          smarter,
        });

        const withReply = [...next, { role: "assistant" as const, content: reply }];
        setMessages(withReply);

        // Speak it (drives the talking mouth); fall back to idle if muted.
        if (voiceOn) {
          setStatus("talking");
          speak(reply, { onEnd: () => setStatus("idle") });
        } else {
          setStatus("idle");
        }

        // Fold into memory every few turns (best-effort, off the hot path).
        const visible = withReply.filter((m) => !m.hidden).length;
        if (shouldRefreshMemory(visible)) {
          refreshMemory(companionRef.current, withReply).then((updated) => {
            if (updated !== companionRef.current) {
              onMemory({ facts: updated.facts, summary: updated.summary, lastSeen: Date.now() });
            }
          });
        }
      } catch (e: any) {
        setError(e?.message || "Couldn't reach the brain — check your connection and try again.");
        setStatus("idle");
      } finally {
        busy.current = false;
      }
    },
    [smarter, voiceOn, speak, onMemory]
  );

  /** Persist memory immediately (e.g. when leaving the chat). */
  const flushMemory = useCallback(async () => {
    const visible = messagesRef.current.filter((m) => !m.hidden);
    if (visible.length < 2) return;
    const updated = await refreshMemory(companionRef.current, messagesRef.current);
    if (updated !== companionRef.current) {
      onMemory({ facts: updated.facts, summary: updated.summary, lastSeen: Date.now() });
    }
  }, [onMemory]);

  return { messages, status, error, speaking, send, clearError, flushMemory };
}
