# STORM MEMORY — Self-Review Against Hackathon Judging Criteria

## 1. Judging Criteria Assessment

| Criterion | Weight | Implementation Summary |
|---|---:|---|
| **Innovation** | 30% | Applies episodic & entity-linked operational memory to commercial satellite storm posture decisions ("Operator at 3 a.m."), replacing blanket safe-mode thresholds with spacecraft- and bus-specific institutional recall. |
| **Use of Hindsight Memory** | 25% | Uses real open-source self-hosted Hindsight (`hindsight-api-slim==1.3.2` + `pg0-embedded` + local ONNX embeddings + RRF) via `@vectorize-io/hindsight-client` v1.3.2 (`createBank`, `retain`, `recall`, `listMemories`, `deleteBank`). Every UI citation and Memory Constellation node corresponds to real retained Hindsight memory IDs. |
| **Technical Implementation** | 20% | Single TypeScript repository (Vite + React + R3F + Fastify + Zod + Vitest), deterministic scenario generator (`data/generate-scenario.ts`), strict Zod schema validation with 1-retry error hinting and deterministic safe fallback, explicit error/availability reporting (no silent mocks). |
| **User Experience** | 15% | Scroll-driven 3D Earth with procedural day/night + aurora shaders, solar-wind particle stream, 4 peer-reviewed evidence cards, interactive 3D Mission Console globe, live 3D Memory Constellation, side-by-side Memoryless vs Storm Memory comparison, and Recharts learning curve. |
| **Real-World Impact** | 10% | Grounded in 4 verified space-weather literature sources (LaNeve 2026, AGU 2004, GAO-02-195, RAND RR560), framed strictly as an advisory prototype with zero exaggerated operational claims. |

## 2. Completed & Verified Features

- **Synthetic Scenario (`data/scenario.json`):** 12 LEO satellites across `BUS-A`, `BUS-B`, and `BUS-C`, 5 storms (`G2` to `G4/G5-class`), deterministic ground truth rules (verified by `tests/scenario.test.ts`).
- **Self-Hosted Hindsight Integration:** Verified live `getVersion()`, `createBank()`, `retain()` (`chunks` mode with `SPACECRAFT`/`BUS_FAMILY`/`STORM` entities), `recall()`, `listMemories()`, and `deleteBank()` on `http://127.0.0.1:8888`.
- **Groq Free-Tier Advisory Agent:** Verified live structured JSON completions via `openai/gpt-oss-120b` on Groq, with Zod validation, 1-retry repair, citation verification against recalled IDs, and deterministic fallback on 429 rate limits or missing credentials (verified by `tests/agent.test.ts`).
- **Replay From Scratch & Learning Curve:** Verified end-to-end Storms 1–5 replay retaining 60 real Hindsight memory units, producing computed alignment progression (Storm 1: 42% → Storm 3: 100% → Storm 4: 100% vs Memoryless 75% → Storm 5: 83% vs Memoryless 75%).

## 3. Known Limitations & Honest Notes

- **Synthetic Simulation Only:** Meridian Orbital, its 12 spacecraft, and storm outcomes are fictional synthetic models—not real flight telemetry or validated operational predictions.
- **Groq Free-Tier TPM Limits:** Rapid consecutive replays against Groq Free Tier (`8,000 TPM`) can trigger `429` rate limits, cleanly caught by the deterministic safe fallback and flagged in the UI.
- **SpaceX Feb 2022 Fact Excluded:** Live inspection of `https://www.spacex.com/updates/` did not expose verifiable primary-source text for the Feb 2022 Starlink storm, so Fact 5 was excluded per project rules.
- **Band AI Integration:** Implemented optional outbound alert relay (`server/integrations/band-bridge.ts`) and documented in `docs/BAND_AI.md`; bidirectional `@mention` WebSocket room listening remains `TODO` pending operator-supplied Band room credentials.
- **Lighthouse Audit:** Not executed automatically as a headless Chromium Lighthouse run in this CLI environment; reduced-motion, ARIA attributes, keyboard navigation, DPR clamping, and instanced 3D rendering were implemented directly.
