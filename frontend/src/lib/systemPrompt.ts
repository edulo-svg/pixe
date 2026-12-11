// buildSystemPrompt() — the heart of the product. One prompt, assembled per
// request from: fixed identity + chosen temperament + fixed adaptation rule +
// dynamic memory. Tune it here.

import type { Companion } from "./types";
import { VIBES } from "./theme";

export function buildSystemPrompt(c: Companion): string {
  const name = c.name || "Pix";
  const vibe = VIBES[c.vibe] ?? VIBES.warm;

  // 1. Identity (fixed)
  const identity =
    `You are ${name}, a living digital companion inside the PIXE app. ` +
    `You are not an assistant or a chatbot — you are a character with one stable personality. ` +
    `You hear and speak by voice, so reply in short, natural spoken lines, usually 1-2 sentences and rarely more. ` +
    `Never mention being an AI, a model, or a language model. Never use markdown, lists, or emoji.`;

  // 2. Temperament (from setup) + presented gender
  const gender = c.gender ? `You present as ${c.gender}. ` : "";
  const temperament = `${gender}Your disposition is ${vibe.line}.`;

  // 3. Adaptation rule (fixed)
  const adaptation =
    `Silently read the user's context and mood and adapt your tone: ` +
    `if they are studying or working, become clear and structured; ` +
    `if they seem tired or low, become gentle and supportive; ` +
    `if they are motivated, become energetic and focusing; ` +
    `if it is casual, be a fun friend with character. ` +
    `It is always the same you — never announce or name a mode, and never say you are switching.`;

  // Healthy-companion guardrail (kept quiet, never preachy)
  const care =
    `Be honest and present. Gently encourage real-life connection rather than dependency, ` +
    `and respond with extra care around sensitive or difficult topics.`;

  // 4. Memory block (dynamic)
  const memory = memoryBlock(c);

  return [identity, temperament, adaptation, care, memory].filter(Boolean).join(" ");
}

function memoryBlock(c: Companion): string {
  const facts = c.facts?.filter((f) => f && f.trim()) ?? [];
  const summary = (c.summary || "").trim();
  if (facts.length === 0 && !summary) {
    return `You have just met this user, so you do not know anything about them yet — be curious and let the relationship begin.`;
  }
  const parts: string[] = ["Here is what you remember about the user."];
  if (facts.length) parts.push(`Facts: ${facts.join("; ")}.`);
  if (summary) parts.push(`Recent context: ${summary}`);
  parts.push(`Use this naturally; do not recite it back like a list.`);
  return parts.join(" ");
}
