# STORM MEMORY

[![Zero Budget](https://img.shields.io/badge/Budget-%E2%82%B90%20Open%20Source-2DD4BF)](#zero-budget-architecture)
[![Hindsight](https://img.shields.io/badge/Memory-Self--Hosted%20Hindsight%201.3.2-34D399)](https://hindsight.vectorize.io/)
[![Groq](https://img.shields.io/badge/LLM-Groq%20Free%20Tier-F59E0B)](https://console.groq.com/docs)
[![TypeScript](https://img.shields.io/badge/Stack-TypeScript%20%7C%20React%20%7C%20Fastify-38BDF8)](#technology-stack)

**Advisory AI Mission-Operations Agent That Remembers Your Fleet's Space-Weather History**

> **"Generic AI knows the textbook. Storm Memory knows YOUR fleet."**

> **Advisory & Synthetic Data Disclaimer:** `SYNTHETIC SCENARIO — MERIDIAN ORBITAL`. Storm Memory is an advisory prototype built for the *AI Agents That Learn Using Hindsight* hackathon. It does **not** predict geomagnetic storms, replace human operators, guarantee spacecraft safety, or claim real-world operational validation.

---

## The Problem

Satellite operators face urgent decisions during geomagnetic storms—whether to command **safe mode**, **raise altitude**, **defer maneuvers**, or **continue monitoring**—yet severe storms occur rarely for any single operator, leaving institutional memory scattered:

1. **Limited operational mitigation:** A 2026 survey of 26 satellite operators during Solar Cycle 25 found only **2 operators (8%)** placed satellites in safe mode or moved them despite literature recommendations — [LaNeve (2026), *Space Weather*](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2026SW005072).
2. **Manual historical compilation:** After the October–November 2003 storms, spacecraft responses and recovery times had to be compiled manually into tables — [AGU *Space Weather* (2004)](https://agupubs.onlinelibrary.wiley.com/doi/pdfdirect/10.1029/2004SW000064).
3. **Inconsistent lesson transfer:** GAO found NASA lacked assurance that lessons learned were applied to future missions, partly because teams lacked sufficient time to capture lessons — [GAO-02-195 (2002)](https://www.gao.gov/assets/gao-02-195.pdf).
4. **Commercial data-sharing limitations:** Commercial operators may be reluctant to share detailed anomaly data, making each operator's own operational history especially valuable — [RAND RR560 (2014)](https://www.rand.org/pubs/research_reports/RR560.html).

---

## Architecture

```mermaid
flowchart TD
  O[Operator] --> A[Storm Memory Agent]
  A --> R[Hindsight Recall: Spacecraft + Bus + Forecast]
  R --> M[Relevant Cited Memories]
  M --> G[Groq Free-Tier LLM + Zod Validation]
  G --> Out[Advisory Output: Memoryless vs Storm Memory]
  Out --> D[Human Decision & Reasoning]
  D --> GT[Synthetic Storm Outcome]
  GT --> Ret[Hindsight Retain]
  Ret --> R
```

---

## Features

![STORM MEMORY Mission Console](docs/mission-console.png)

- **Cinematic Scroll-Driven 3D Story:** Procedural day/night Earth shader, Fresnel atmosphere, polar aurora ribbons, solar-wind particle stream, and 4 animated evidence cards + the fictional *"Operator at 3 a.m."* scenario.
- **Interactive Mission Console:** 3D globe with 12 fictional LEO satellites across 3 bus families (`BUS-A`, `BUS-B`, `BUS-C`), storm timeline (Storms 1–5: `G2` → `G4/G5-class`), side-by-side **Memoryless vs Storm Memory** comparison, operator override + reasoning bar, and ground-truth outcome reveal.
- **Genuine Self-Hosted Hindsight Memory:** Connects via `@vectorize-io/hindsight-client` (`v1.3.2`) to a local open-source Hindsight server (`pg0` + local ONNX embeddings + RRF reranking). Never fakes memory or silently falls back to mock storage.
- **Live 3D Memory Constellation & Learning Curve:** Renders real retained memory stars connected to spacecraft, bus families, and storms, plus a Recharts learning curve computed from actual ground-truth evaluations.
- **Replay From Scratch:** Deletes and recreates the `meridian-orbital` bank via Hindsight's official `deleteBank()` API and replays Storms 1–5 sequentially.

---

## Technology Stack

- **Frontend:** Vite, React 19, TypeScript, Three.js, React Three Fiber, `@react-three/drei`, Tailwind CSS v4, GSAP + ScrollTrigger, Framer Motion, Zustand, Recharts, Lenis
- **Backend:** Node.js, Fastify, TypeScript, Zod
- **Memory Engine:** Self-hosted open-source Hindsight (`hindsight-api-slim==1.3.2`, `pg0-embedded`, `onnxruntime`) + `@vectorize-io/hindsight-client` (`1.3.2`)
- **AI Reasoning:** Groq Free API (`openai/gpt-oss-120b`) with Zod validation, 1-retry repair, citation verification, and deterministic safe fallback
- **Collaboration (Optional):** Band AI (`docs/BAND_AI.md`)

---

## Installation & Running Locally (₹0 Setup)

### 1. Install Node.js dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Set your free Groq API key (`GROQ_API_KEY` and `HINDSIGHT_API_LLM_API_KEY`) from [console.groq.com/keys](https://console.groq.com/keys). Keep `HINDSIGHT_API_LLM_GROQ_SERVICE_TIER=on_demand` for Groq Free Tier compatibility.

### 3. Install & start self-hosted Hindsight (one-time local setup)

See [`docs/HINDSIGHT_USAGE.md`](docs/HINDSIGHT_USAGE.md) for full details. On Windows without Docker (using a local Python 3.12 venv via `uv` because `onnxruntime<=1.20.1` targets Python `<=3.13`):

```powershell
python -m pip install --target .tools/uv uv
.tools\uv\bin\uv.exe venv .venv-hindsight --python 3.12
.tools\uv\bin\uv.exe pip install --python .venv-hindsight\Scripts\python.exe "hindsight-api-slim[embedded-db,local-onnx]==1.3.2"
.venv-hindsight\Scripts\hindsight-api.exe --host 127.0.0.1 --port 8888
```

### 4. Seed scenario & launch demo

```bash
npm run seed
npm run demo
```

Or run web + API separately after Hindsight is up:

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Testing & Verification

```bash
npm run test
npm run build
```

---

## Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/HINDSIGHT_USAGE.md`](docs/HINDSIGHT_USAGE.md)
- [`docs/BAND_AI.md`](docs/BAND_AI.md)
- [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md)
- [`docs/SELF_REVIEW.md`](docs/SELF_REVIEW.md)

## Suggested Repository Topics

`space-weather` · `satellite-operations` · `ai-agents` · `hindsight` · `agent-memory` · `threejs` · `react-three-fiber` · `groq` · `typescript` · `hackathon`
