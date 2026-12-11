import { Router } from "express";
import { callLLM, LLMError, type LLMMessage } from "../llm.js";

const router = Router();

const MEMORY_MODEL = process.env.MEMORY_MODEL || "llama-3.3-70b-versatile";

/**
 * POST /api/memory/summarise
 * Body: {
 *   companionName: string,
 *   facts: string[],            // current durable facts
 *   summary: string,            // current rolling summary
 *   transcript: {role, content}[]  // recent conversation to fold in
 * }
 * Returns: { facts: string[], summary: string }
 *
 * Merges new information into the existing memory: dedupes, drops stale items,
 * keeps it short. Runs on Sonnet for better judgement.
 */
router.post("/summarise", async (req, res) => {
  const { companionName, facts, summary, transcript } = req.body ?? {};

  if (!Array.isArray(transcript) || transcript.length === 0) {
    return res.status(400).json({ error: "No transcript to summarise." });
  }

  const convo = (transcript as any[])
    .filter((m) => m && typeof m.content === "string" && m.content.trim())
    .map((m) => `${m.role === "user" ? "User" : companionName || "Companion"}: ${m.content}`)
    .join("\n")
    .slice(0, 12000);

  const currentFacts = Array.isArray(facts) ? facts.slice(0, 60) : [];
  const currentSummary = typeof summary === "string" ? summary : "";

  const system =
    "You maintain the long-term memory a digital companion keeps about its user. " +
    "You will be given the current memory and a recent conversation. " +
    "Update the memory by MERGING: keep durable, useful facts about the user " +
    "(name, preferences, ongoing situations, important people, goals, recurring topics). " +
    "Deduplicate, rewrite for brevity, and DROP anything outdated or trivial. " +
    "Write a short rolling summary (2-4 sentences) of what is going on in the user's life and the relationship. " +
    "Reply with ONLY a JSON object of the form " +
    '{"facts": string[], "summary": string} and nothing else. ' +
    "Keep facts to at most 25 short items, each a single plain sentence.";

  const userMsg =
    `CURRENT FACTS:\n${currentFacts.length ? currentFacts.map((f) => `- ${f}`).join("\n") : "(none)"}\n\n` +
    `CURRENT SUMMARY:\n${currentSummary || "(none)"}\n\n` +
    `RECENT CONVERSATION:\n${convo}\n\n` +
    "Return the updated memory as JSON now.";

  const messages: LLMMessage[] = [{ role: "user", content: userMsg }];

  try {
    const raw = await callLLM({
      model: MEMORY_MODEL,
      system,
      messages,
      max_tokens: 800,
      temperature: 0.3,
      jsonMode: true,
    });

    const parsed = extractJson(raw);
    if (!parsed) {
      return res.status(502).json({ error: "Could not parse memory update." });
    }
    const outFacts = Array.isArray(parsed.facts)
      ? parsed.facts.filter((f: unknown) => typeof f === "string" && f.trim()).slice(0, 25)
      : currentFacts;
    const outSummary =
      typeof parsed.summary === "string" ? parsed.summary.trim() : currentSummary;

    res.json({ facts: outFacts, summary: outSummary });
  } catch (e) {
    const err = e as LLMError;
    res.status(err.status || 500).json({ error: err.message || "Summarise failed." });
  }
});

/** Pull the first JSON object out of a model reply, tolerating stray prose. */
function extractJson(text: string): any | null {
  try {
    return JSON.parse(text);
  } catch {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) return null;
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch {
      return null;
    }
  }
}

export default router;
