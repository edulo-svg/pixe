// Calls to our own backend (never to Anthropic directly — the key stays server-side).

import type { ChatMessage } from "./types";

const BASE = import.meta.env.VITE_API_BASE ?? "";

export class ApiError extends Error {}

interface ChatArgs {
  system: string;
  messages: ChatMessage[];
  smarter?: boolean;
  signal?: AbortSignal;
}

/** Send a turn to Claude (via the backend) and get a short spoken reply. */
export async function chat({ system, messages, smarter, signal }: ChatArgs): Promise<string> {
  const res = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      system,
      smarter: Boolean(smarter),
      messages: messages
        .filter((m) => !m.hidden || m.role === "user")
        .map((m) => ({ role: m.role, content: m.content })),
    }),
    signal,
  });
  const data = await safeJson(res);
  if (!res.ok) throw new ApiError(data?.error || "Couldn't reach the brain.");
  return (data?.reply as string) ?? "…";
}

interface SummariseArgs {
  companionName: string;
  facts: string[];
  summary: string;
  transcript: ChatMessage[];
}

export interface MemoryUpdate {
  facts: string[];
  summary: string;
}

/** Ask the backend (Sonnet) to fold a conversation into durable memory. */
export async function summariseMemory(args: SummariseArgs): Promise<MemoryUpdate> {
  const res = await fetch(`${BASE}/api/memory/summarise`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      companionName: args.companionName,
      facts: args.facts,
      summary: args.summary,
      transcript: args.transcript.map((m) => ({ role: m.role, content: m.content })),
    }),
  });
  const data = await safeJson(res);
  if (!res.ok) throw new ApiError(data?.error || "Memory update failed.");
  return { facts: data.facts ?? args.facts, summary: data.summary ?? args.summary };
}

async function safeJson(res: Response): Promise<any> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}
