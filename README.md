# PIXE

> Not an app. A presence. A pixel character that's born in conversation and grows into your companion.

PIXE is a voice-first AI companion: a single living pixel-art character you create,
talk to by voice, and bond with over time. It has one stable personality and silently
adapts its tone to your context and mood — it never announces a "mode."

This repo is the MVP: an installable, mobile-first **PWA** frontend plus a tiny **backend
proxy** that keeps the Anthropic API key off the browser.

## What's here

```
pixe/
  frontend/   React + Vite + TypeScript PWA (the app + marketing landing page)
  backend/    Express proxy to Claude + memory summarisation (holds the API key)
```

### Features (MVP)

- **Onboarding** — 3-step create flow (name → colour → temperament) with a live preview.
- **Living face** — a 20×20 pixel character that bobs, blinks, and moves its mouth while speaking.
- **Voice** — press-to-talk speech in (Web Speech `SpeechRecognition`), spoken replies out
  (`SpeechSynthesis`). Text input always works as a fallback.
- **Adaptive personality** — one assembled system prompt (`buildSystemPrompt()`): fixed identity +
  chosen temperament + a fixed adaptation rule + dynamic memory.
- **Memory** — durable facts + a rolling summary, merged by Claude (Sonnet) every few turns and on
  exit, persisted locally in IndexedDB and injected into every request.
- **Landing page** — the dark "A presence." marketing page.

## Run it locally

You need **Node 18+**. Two terminals.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # then edit .env and paste your ANTHROPIC_API_KEY
npm run dev               # http://localhost:8787
```

Get a key at <https://console.anthropic.com/>. Until it's set, chat returns a clear error
(everything else — create flow, face, voice plumbing — still works).

### 2. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

Vite proxies `/api/*` to the backend on `:8787`, so no frontend env config is needed in dev.

Open <http://localhost:5173>. Voice input needs Chrome (Web Speech API); typing works everywhere.

## How the personality adapts

`frontend/src/lib/systemPrompt.ts` assembles the prompt from four parts. Try the difference:

- "I have an exam tomorrow, help me study" → clear and structured
- "ugh, rough day" → gentle and supportive

Same character, different tone — and it never names a mode.

## Models (verified June 2026)

- **Chat loop:** `claude-haiku-4-5` (fast, cheap). A "smart" toggle in-chat switches to `claude-sonnet-4-6`.
- **Memory summarisation:** `claude-sonnet-4-6`.

Configure via `backend/.env` (`CHAT_MODEL`, `SMART_MODEL`, `MEMORY_MODEL`). Verify current model
strings against <https://docs.claude.com/en/docs/about-claude/models/overview>.

## Security

The Anthropic key lives only in `backend/.env` and is read server-side. The browser calls the
backend, never Anthropic directly. The backend rate-limits each client (30 req/min) and restricts
CORS to `ALLOWED_ORIGINS`. Never put the key in the frontend.

## Build for production

```bash
cd frontend && npm run build      # outputs dist/ (installable PWA with offline shell)
cd backend  && npm run build      # outputs dist/, run with `npm start`
```

Set `VITE_API_BASE` to the deployed backend origin when the two are on different hosts, and add that
frontend origin to the backend's `ALLOWED_ORIGINS`.

## Out of scope (TODO, intentionally not built)

Accounts/auth beyond the anonymous local profile, payments, physical-device companions,
multi-character collections, app-store packaging, and the voice-driven setup interview.

## Note on this folder

The project sits inside a OneDrive-synced path. `node_modules` is git-ignored; if OneDrive sync
churn is annoying, move the project to a non-synced folder (e.g. `C:\dev\pixe`).
