// Memory orchestration on the client: decide when to refresh durable memory,
// then apply the backend's merged result to the companion. The actual
// merge/summarise judgement runs server-side on Sonnet (see api.summariseMemory).

import type { ChatMessage, Companion } from "./types";
import { summariseMemory } from "./api";

/** Summarise roughly every N user+assistant turns of new conversation. */
const TURNS_PER_REFRESH = 8;

export function shouldRefreshMemory(visibleCount: number): boolean {
  return visibleCount > 0 && visibleCount % TURNS_PER_REFRESH === 0;
}

/**
 * Fold the recent transcript into the companion's facts + summary.
 * Returns a new Companion (or the same one if nothing changed / on failure).
 */
export async function refreshMemory(
  companion: Companion,
  transcript: ChatMessage[]
): Promise<Companion> {
  const recent = transcript.filter((m) => m.content.trim() && !m.hidden).slice(-16);
  if (recent.length === 0) return companion;

  try {
    const update = await summariseMemory({
      companionName: companion.name,
      facts: companion.facts,
      summary: companion.summary,
      transcript: recent,
    });
    return {
      ...companion,
      facts: update.facts,
      summary: update.summary,
      lastSeen: Date.now(),
    };
  } catch {
    // Memory is best-effort; never break the conversation over it.
    return companion;
  }
}
