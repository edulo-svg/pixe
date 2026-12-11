// Provider-agnostic LLM client over the OpenAI-compatible Chat Completions API.
// Defaults to Groq (generous free tier). The API key lives here, on the server,
// and never reaches the browser. To swap providers later, change LLM_BASE_URL
// and the model ids in .env — no other code changes needed.

const BASE_URL = (process.env.LLM_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, "");
const API_URL = `${BASE_URL}/chat/completions`;

export type LLMMessage = { role: "user" | "assistant"; content: string };

export interface LLMRequest {
  model: string;
  system?: string;
  messages: LLMMessage[];
  max_tokens?: number;
  temperature?: number;
  /** Ask the provider to return strict JSON (used by the memory route). */
  jsonMode?: boolean;
}

export class LLMError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getKey(): string {
  const key = process.env.GROQ_API_KEY || process.env.LLM_API_KEY || "";
  if (!key || key.includes("your-key-here")) {
    throw new LLMError("Server is missing GROQ_API_KEY — add it to backend/.env.", 500);
  }
  return key;
}

/** Call the model and return the plain text of the reply. */
export async function callLLM(req: LLMRequest): Promise<string> {
  const key = getKey();

  // OpenAI-style: the system prompt is just the first message.
  const messages: Array<{ role: string; content: string }> = [];
  if (req.system) messages.push({ role: "system", content: req.system });
  for (const m of req.messages) messages.push({ role: m.role, content: m.content });

  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: req.model,
        messages,
        max_tokens: req.max_tokens ?? 1024,
        temperature: req.temperature,
        ...(req.jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
    });
  } catch {
    throw new LLMError("Could not reach the model provider.", 502);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new LLMError(
      `Provider returned ${res.status}: ${body.slice(0, 300)}`,
      res.status === 401 ? 500 : 502
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return (data.choices?.[0]?.message?.content ?? "").trim();
}
