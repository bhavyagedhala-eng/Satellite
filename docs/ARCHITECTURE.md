# STORM MEMORY — System Architecture & Phase 0 Blueprint

> **Advisory Notice:** STORM MEMORY is a fictional, synthetic-scenario advisory prototype (`SYNTHETIC SCENARIO — MERIDIAN ORBITAL`). It does not predict geomagnetic storms, replace human satellite operators, guarantee spacecraft safety, or represent real-world operational validation.

## 1. Zero-Budget Technology Stack (₹0)

| Layer | Technology | Cost | Notes |
|---|---|---|---|
| Frontend UI & 3D | Vite, React, TypeScript, Three.js, React Three Fiber, `@react-three/drei`, `@react-three/postprocessing`, Tailwind CSS, GSAP + ScrollTrigger, Framer Motion, Zustand, Recharts, Lenis | ₹0 | MIT / Apache-2.0 open-source |
| Backend API | Node.js v26, Fastify, TypeScript, Zod | ₹0 | Single TypeScript monorepo/workspace |
| Memory Engine | Open-source self-hosted Hindsight (`hindsight-api-slim` + embedded `pg0` + ONNX embeddings) & `@vectorize-io/hindsight-client` v1.3.2 | ₹0 | No Hindsight Cloud; runs locally on `http://127.0.0.1:8888` |
| AI Reasoning | Groq Free API (`openai/gpt-oss-120b` verified active; `qwen/qwen3-32b` retired on Groq) | ₹0 | Free-tier rate limits respected; Zod validation + 1 retry + deterministic safe fallback |
| Collaboration Bridge | `@band-ai/sdk` (optional, MIT) + Band Desktop documentation | ₹0 | Optional live room relay when free `BAND_API_KEY` is configured |

## 2. Environment Verification Summary (Phase 0)

- **Node.js:** `v26.14.0` / **npm:** `11.21.3`
- **Git:** `2.56.1.windows.2` + GitHub CLI (`gh`) authenticated for `bhavyagedhala-eng/Satellite.git`
- **Docker / WSL:** Not installed on this Windows host.
- **Python:** System `3.15.2` (note: `onnxruntime<=1.20.1` required by `hindsight-api-slim` does not yet publish Python 3.15 Windows wheels; therefore self-hosted Hindsight runs cleanly via a local `uv`-managed Python 3.12 virtual environment `.venv-hindsight` with `pg0-embedded` + `local-onnx`).
- **Groq Models Verified:** `openai/gpt-oss-120b` and `openai/gpt-oss-20b` are live on the account (`qwen/qwen3-32b` has been retired by Groq; `qwen/qwen3.8-27b` is available).
- **SpaceX Feb 2022 Fact Check:** `https://www.spacex.com/updates/` did not expose verifiable primary-source text for the Feb 2022 Starlink storm in its live HTML response, so Fact 5 is excluded per project policy. Only the 4 verified primary/peer-reviewed facts (LaNeve 2026, Allen 2004, GAO-02-195, RAND RR560) are included.

## 3. High-Level Architecture

```
Browser (Vite + React + R3F 3D Globe + Memory Constellation + Recharts)
   │  REST JSON (/api/scenario, /api/advise, /api/decision, /api/outcome, /api/reset, /api/health)
   ▼
Fastify Backend (TypeScript + Zod)
   ├── Synthetic Scenario Engine (data/scenario.json — deterministic 12 sats, 3 bus families, 5 storms)
   ├── Advisory Agent (Groq openai/gpt-oss-120b -> Zod schema -> 1 retry -> deterministic fallback)
   │      ├── Memoryless mode (no historical memories passed)
   │      └── Storm Memory mode (recalled + verified memories from Hindsight)
   └── MemoryProvider Interface
          ├── HindsightProvider (default: @vectorize-io/hindsight-client -> self-hosted :8888)
          └── LocalMockProvider (unit tests / explicit offline dev only; never silently substituted)
```
