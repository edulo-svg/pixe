import { Router } from "express";
import { callLLM, LLMError, type LLMMessage } from "../llm.js";

const router = Router();

const CHAT_MODEL = process.env.CHAT_MODEL || "llama-3.1-8b-instant";
const SMART_MODEL = process.env.SMART_MODEL || "llama-3.3-70b-versatile";

/**
 * POST /api/chat
 * Body: { system: string, messages: {role, content}[], smarter?: boolean }
 * Returns: { reply: string }
 *
 * The frontend assembles the personality + memory into `system`; this route
 * just forwards to Claude with the right model and a spoken-length cap.
 */
router.post("/", async (req, res) => {
  const { system, messages, smarter } = req.body ?? {};

  if (typeof system !== "string" || !Array.isArray(messages)) {
    return res.status(400).json({ error: "Bad request: need system + messages." });
  }

  // Sanitise: keep only well-formed turns, cap the window server-side too.
  const turns: LLMMessage[] = messages
    .filter(
      (m: any) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim()
    )
    .slice(-12)
    .map((m: any) => ({ role: m.role, content: String(m.content).slice(0, 4000) }));

  if (turns.length === 0) {
    return res.status(400).json({ error: "No usable messages." });
  }

  try {
    const reply = await callLLM({
      model: smarter ? SMART_MODEL : CHAT_MODEL,
      system: system.slice(0, 8000),
      messages: turns,
      max_tokens: 220, // replies are short + spoken-style
      temperature: 0.8,
    });
    res.json({ reply: reply || "…" });
  } catch (e) {
    const err = e as LLMError;
    res.status(err.status || 500).json({ error: err.message || "Chat failed." });
  }
});

export default router;
