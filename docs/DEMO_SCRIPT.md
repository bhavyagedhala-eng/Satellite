# STORM MEMORY — Demonstration Scripts

> All operational metrics and fleet events shown in the console are from `SYNTHETIC SCENARIO — MERIDIAN ORBITAL` (not real-world operational validation).

---

## 1. 60-Second Judge Demo

1. **0:00–0:12 — The Problem (Scene 1 & 2):**
   - Open the landing hero (`Every storm is a once-in-years event. Your agent should remember all of them.`).
   - Scroll briefly past the 4 peer-reviewed evidence cards (LaNeve 2026: only 2/26 operators safed/moved; 2003 manual tables; GAO lack of time; RAND private commercial history) and the *"Operator at 3 a.m."* scenario.
2. **0:12–0:25 — The Solution & Replay (Scene 3 & 4):**
   - Click **Launch mission console**.
   - Confirm the green **Hindsight: Connected (meridian-orbital)** badge and **Groq: openai/gpt-oss-120b** badge.
   - Click **Replay From Scratch** to wipe the Hindsight bank via `deleteBank()`, recreate it, and replay Storms 1–5 live through real `retain()` and `recall()` calls.
3. **0:25–0:45 — Watch Storm 4 Side-by-Side Differentiation:**
   - The console automatically highlights **Storm 4 — 03:14 UTC G4 Upgrade**.
   - Point at the **Side-by-Side** comparison:
     - **Memoryless Agent** applies uniform `SAFE_MODE` across all 12 spacecraft.
     - **Storm Memory Agent** recalls real Hindsight IDs (`mem:...`), keeps `MER-C01..C03` in `RAISE_ALTITUDE` (410–432 km VLEO drag history), protects `BUS-A` star-trackers, and cites exact memory IDs.
4. **0:45–1:00 — Live Memory Constellation & Learning Curve:**
   - Point to the **3D Memory Constellation** lighting up recalled memory stars connected to `BUS-A/B/C` and `MER-*` satellites, and the **Learning Curve** chart showing computed alignment rising across Storms 1–5.

---

## 2. Detailed 3-Minute Walkthrough

1. **0:00–0:40 — Cinematic Context (Scenes 0–3):**
   - Walk through the orbital loader, Fresnel Earth shader, polar aurora ribbons, and solar wind particle stream intensifying as you scroll into Scene 2.
   - Highlight the 4 verified evidence cards with source links and explain why private operator memory is irreplaceable.
   - Show the Scene 3 split-screen (`Without Memory` vs `With Storm Memory` + 3D Constellation preview).
2. **0:40–1:30 — Storm 1 Cold Start (`Insufficient history`):**
   - Select **STORM-1 (G2)** on the left timeline and click **Advise Fleet**.
   - Show that with an empty bank, Storm Memory honestly reports *"Insufficient history — falling back to textbook thresholds."*
   - Click **Accept & Retain All 12 Spacecraft** in the Decision Bar to record Storm 1 outcomes into Hindsight. Point out `BUS-A` star-tracker dropout anomalies in the revealed outcomes and new memory stars appearing in the Memory Constellation.
3. **1:30–2:20 — Storms 2–4 Progressive Learning:**
   - Run **STORM-2 (Helios G3 Over-Call)** and **STORM-3 (High-Speed Stream G3)**, or trigger **Replay From Scratch**.
   - Select **STORM-4 (03:14 UTC G4 Upgrade)** and click a satellite on the 3D globe (e.g., `MER-C01` at 410 km vs `MER-C04` at 565 km, or `MER-A01`).
   - Show the side-by-side difference between Memoryless and Storm Memory, plus exact cited `mem:...` tags.
4. **2:20–3:00 — Override, Reveal Outcome & Architecture (Scenes 5–6):**
   - Override a single satellite's posture in the Decision Bar, type operator reasoning, and click **Reveal Outcome** to watch real Hindsight retention return a live memory unit ID.
   - Scroll to Scene 5 & 6 to show the closed-loop Hindsight architecture diagram, potential beneficiaries, roadmap, and advisory-only disclaimers.
