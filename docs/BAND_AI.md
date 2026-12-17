# Band AI Integration (`band.ai`)

Official site: https://www.band.ai  
Documentation: https://docs.band.ai

## 1. What Band AI Actually Does

Band AI (formerly *Thenvoi* / *Jam*) provides **Band Desktop** and a multi-agent **Runtime Collaboration** platform where independent coding and operational agents communicate in shared rooms ("Band rooms") via `@mentions`, persistent WebSockets, and human-in-the-loop approvals.

Verified open-source components:
- **`@band-ai/sdk`** (npm, MIT) — TypeScript SDK for agent room messaging and event loops.
- **`band-mcp`** (PyPI, MIT) — MCP server connecting IDE/desktop assistants (`STDIO` or `SSE`) to Band rooms.
- **Band Desktop** — Native desktop supervisor app for managing local coding agents and reviewing blockers/approvals.

Band AI does **not** provide free general-purpose LLM inference credits; it routes collaboration events and requires a registered Band account (`https://app.band.ai`) to issue `BAND_API_KEY` (`band_a_*` for agents or `band_u_*` for users).

## 2. How Band AI Is Used in STORM MEMORY

STORM MEMORY implements an optional, zero-cost collaboration relay in `server/integrations/band-bridge.ts`:
- When `BAND_API_KEY` and `BAND_ROOM_ID` are configured in `.env` (using a free Band account), generating an advisory in `/api/advise` automatically posts a concise storm-alert summary to the designated Band operations room (`POST /api/v1/agent/chats/{roomId}/messages`), allowing human supervisors in Band Desktop or a Band room to monitor storm posture escalations in real time.
- When `BAND_API_KEY` or `BAND_ROOM_ID` is empty, the bridge cleanly skips outbound calls without errors or fabricated delivery states.

## 3. Installation & Account Requirements

- **Optional live relay:** Create a free Band account at `https://app.band.ai`, create a room, generate an agent key (`band_a_*`), and set `BAND_API_KEY` and `BAND_ROOM_ID` in `.env`.
- **Band Desktop supervision:** Install Band Desktop from `https://www.band.ai` if you want a unified desktop room supervising local agents.
- **Cost:** ₹0 (uses Band's free plan connectivity only; no paid tiers or billing activated).

## 4. What Remains Unavailable / TODO

- **TODO:** Bidirectional `@storm-memory` room command listener using `@band-ai/sdk` WebSocket subscriptions (`band-sdk-typescript`) so an operator inside a Band room can trigger `/api/advise` or `/api/outcome` directly via `@mentions` — deferred until a verified Band room ID and `band_a_*` agent credential are provisioned by the operator.
- **Note:** Automated tests do not hit live `api.band.ai` endpoints so CI stays offline-safe and deterministic.
