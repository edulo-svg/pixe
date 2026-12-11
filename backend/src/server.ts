import "dotenv/config";
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import chatRoute from "./routes/chat.js";
import memoryRoute from "./routes/memory.js";

const app = express();
const PORT = Number(process.env.PORT) || 8787;

const allowed = (process.env.ALLOWED_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, cb) {
      // Allow same-origin / tools with no Origin header, plus the allow-list.
      if (!origin || allowed.includes(origin)) return cb(null, true);
      cb(new Error("Origin not allowed"));
    },
  })
);
app.use(express.json({ limit: "256kb" }));

// Basic per-client rate limit on the model routes.
const limiter = rateLimit({
  windowMs: 60_000,
  limit: 30, // 30 requests/min/IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests — slow down a moment." },
});

const keyMissing = () => {
  const k = process.env.GROQ_API_KEY || process.env.LLM_API_KEY || "";
  return !k || k.includes("your-key-here");
};

app.get("/health", (_req, res) => {
  res.json({ ok: true, hasKey: !keyMissing() });
});

app.use("/api/chat", limiter, chatRoute);
app.use("/api/memory", limiter, memoryRoute);

app.listen(PORT, () => {
  console.log(`PIXE backend listening on http://localhost:${PORT}`);
  if (keyMissing()) {
    console.warn("⚠  GROQ_API_KEY is not set — chat will return an error until you add it to backend/.env");
  }
});
