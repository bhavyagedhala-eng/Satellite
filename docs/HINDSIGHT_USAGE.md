# Hindsight Memory Integration Guide

STORM MEMORY uses the open-source, self-hosted **Hindsight** engine as its genuine persistent memory layer—never Hindsight Cloud, and never a silent mock fallback in production.

## 1. Official SDK & Version

- **Package:** `@vectorize-io/hindsight-client` (`^1.3.2`, verified `1.3.2` installed)
- **Server:** `hindsight-api-slim==1.3.2` (`hindsight-api` CLI) with embedded `pg0` (`pg0-embedded==0.18.1`), `pgvector`, local ONNX embeddings (`onnxruntime`), and RRF reranking (`HINDSIGHT_API_RERANKER_PROVIDER=rrf`).
- **Implementation files:**
  - `server/memory/types.ts` — `MemoryProvider` abstraction
  - `server/memory/hindsight-provider.ts` — Default `HindsightProvider`
  - `server/memory/local-mock-provider.ts` — `LocalMockProvider` (unit tests / explicit offline testing only)

## 2. Verified SDK Methods Used

All calls in `server/memory/hindsight-provider.ts` use methods verified directly in `@vectorize-io/hindsight-client`:

| Operation | SDK Call | Purpose |
|---|---|---|
| Health check | `client.getVersion()` | Confirms self-hosted Hindsight reachability and API version. |
| Bank creation | `client.createBank(bankId, options)` | Creates/updates the `meridian-orbital` bank with `retainExtractionMode: 'chunks'`, text search, graph retrieval, and temporal retrieval enabled. |
| Retain memory | `client.retain(bankId, content, options)` | Stores each operator decision + revealed outcome synchronously (`async: false`) with `documentId`, `timestamp`, `context`, `metadata`, `entities`, and `tags` (`[storm_id, spacecraft_id, bus_family]`). |
| Fetch memory ID | `client.listMemories(bankId, { documentId, limit })` | Retrieves the genuine server-assigned memory unit `id` immediately after `retain()`. |
| Recall memories | `client.recall(bankId, query, options)` | Executes multi-strategy search (`budget: 'mid'`, `tagsMatch: 'any'`) across spacecraft, bus-family, and forecast-accuracy queries. |
| List memories | `client.listMemories(bankId, { limit })` | Lists real retained memory units to populate the 3D Memory Constellation and Learning Curve. |
| Reset / Delete bank | `client.deleteBank(bankId)` | Permanently deletes the memory bank, entities, and stored memories, then calls `ensureBank(bankId)` to recreate a clean bank. |

## 3. Memory Bank Design (`meridian-orbital`)

Each retained memory unit captures:
- `storm_id` & `storm_level` (`G2`, `G3`, `G4`, `G4/G5-class`)
- `spacecraft_id` & `bus_family` (`BUS-A`, `BUS-B`, `BUS-C`)
- `recommended_action` & `operator_decision`
- `actual_outcome` & `anomaly_occurred`
- `cost_units`, `lost_science_hours`, `fuel_impact_kg`
- `operator_reasoning` & `aligned_with_optimal`

## 4. Citation Validation

Before Groq generates recommendations in `Storm Memory` mode:
1. `adviseOnStorm()` runs three targeted `recallForStorm()` queries (spacecraft anomalies, bus-family patterns, forecast-source accuracy) and deduplicates by Hindsight memory unit `id`.
2. If zero memories are recalled, the backend explicitly returns `"Insufficient history — falling back to textbook thresholds."`
3. Otherwise, only those recalled memories are sent to Groq (`openai/gpt-oss-120b`).
4. `validateAndVerifyAdvice()` in `server/agent/schema.ts` validates the JSON with Zod and strips any `memory_ids` that do not exist verbatim in the recalled Hindsight result set.

## 5. Reset & Replay From Scratch Procedure

Clicking **Replay From Scratch** (`POST /api/reset`):
1. Verifies Hindsight is reachable (returns HTTP 503 if unreachable—never fakes a reset).
2. Calls `client.deleteBank('meridian-orbital')` and recreates the empty bank via `ensureBank()`.
3. Clears active session outcomes.
4. Replays Storms 1 through 5 sequentially: for each storm, recalls whatever memories exist at that point, generates recommendations, evaluates deterministic ground truth, and retains the 12 new decisions/outcomes into Hindsight before moving to the next storm.

## 6. Free Self-Hosted Setup (Zero-Budget, No Docker Required on Windows)

Because Docker Desktop and WSL were not present on the Windows development host and `onnxruntime<=1.20.1` used by `hindsight-api-slim` targets Python <= 3.13 (while system Python was 3.15), self-hosted Hindsight is installed in a local Python 3.12 virtual environment via `uv`:

```powershell
python -m pip install --target .tools/uv uv
.tools\uv\bin\uv.exe venv .venv-hindsight --python 3.12
.tools\uv\bin\uv.exe pip install --python .venv-hindsight\Scripts\python.exe "hindsight-api-slim[embedded-db,local-onnx]==1.3.2"
```

Start the self-hosted Hindsight server locally (using `.env` settings for `pg0`, `groq`, `onnx`, and `rrf`):

```powershell
.venv-hindsight\Scripts\hindsight-api.exe --host 127.0.0.1 --port 8888
```

## 7. Error Handling

- If Hindsight is stopped or unreachable, `/api/health` sets `hindsight.reachable = false` with the exact connection error, `/api/advise` marks `memory_status = 'hindsight-unavailable'`, and `/api/outcome` returns HTTP 502 if retention fails.
- `LocalMockProvider` is used exclusively inside automated unit tests (`tests/memory.test.ts`, `tests/agent.test.ts`).
