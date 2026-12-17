import { z } from 'zod';
import type {
  PostureAction,
  RecalledMemoryItem,
  SatelliteSpec,
  SpacecraftRecommendation,
  StormEvent,
} from '../../shared/types.js';
import { validateAndVerifyAdvice } from './schema.js';

export interface GroqCallConfig {
  apiKey: string;
  model: string;
  timeoutMs?: number;
}

export interface AgentRunMeta {
  source: 'groq-llm' | 'deterministic-fallback';
  model: string;
  retried: boolean;
  error_note?: string;
  recommendations: SpacecraftRecommendation[];
}

interface GroqChatCompletionResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
  error?: {
    message?: string;
    code?: string;
  };
}

/**
 * Deterministic safe fallback when Groq is unconfigured, rate-limited, or fails validation twice.
 * Never fabricates memory citations; uses recalled memory patterns honestly if provided.
 */
export function buildDeterministicFallback(
  storm: StormEvent,
  satellites: SatelliteSpec[],
  recalledMemories: RecalledMemoryItem[],
  mode: 'memoryless' | 'storm-memory'
): SpacecraftRecommendation[] {
  const kp = storm.kp_forecast;

  return satellites.map((sat) => {
    if (mode === 'memoryless') {
      // Generic textbook threshold: ignores bus-family & forecast bias nuances
      let action: PostureAction = 'MONITOR';
      let reason = `Generic textbook threshold for ${storm.forecast_level} (Kp ${kp}): baseline monitoring.`;

      if (kp >= 8) {
        action = 'SAFE_MODE';
        reason = `Generic G4+ textbook threshold (Kp ${kp}): uniform SAFE_MODE across fleet.`;
      } else if (kp >= 7) {
        action = 'DEFER_MANEUVERS';
        reason = `Generic G3 textbook threshold (Kp ${kp}): uniform DEFER_MANEUVERS across fleet.`;
      }

      return {
        spacecraft_id: sat.id,
        recommended_action: action,
        confidence: 0.62,
        reasons: [reason],
        memory_ids: [],
      };
    }

    // Storm Memory deterministic fallback: ONLY cites actual recalled memories!
    const matchingMemories = recalledMemories.filter((m) => {
      const text = m.text.toUpperCase();
      return (
        text.includes(sat.id) ||
        text.includes(sat.bus_family) ||
        text.includes(storm.forecast_source)
      );
    });

    if (matchingMemories.length === 0) {
      return {
        spacecraft_id: sat.id,
        recommended_action: kp >= 8 ? 'SAFE_MODE' : kp >= 7 ? 'DEFER_MANEUVERS' : 'MONITOR',
        confidence: 0.58,
        reasons: ['Insufficient history — falling back to textbook thresholds.'],
        memory_ids: [],
      };
    }

    const memTextAll = matchingMemories.map((m) => m.text).join(' | ');
    const citedIds = matchingMemories.slice(0, 3).map((m) => m.id);
    const heliosOvercalled =
      storm.forecast_source === 'HELIOS-ENSEMBLE-B' &&
      recalledMemories.some(
        (m) =>
          m.text.includes('HELIOS-ENSEMBLE-B') &&
          (m.text.toLowerCase().includes('over-called') || m.text.toLowerCase().includes('overcalled'))
      );

    const effectiveKp = heliosOvercalled ? Math.max(kp - 1.0, 5.0) : kp;

    let action: PostureAction = 'MONITOR';
    const reasons: string[] = [];

    if (sat.bus_family === 'BUS-A') {
      const sawDropout = memTextAll.toLowerCase().includes('star-tracker') || memTextAll.toLowerCase().includes('dropout');
      if (effectiveKp >= 6 && sawDropout) {
        action = 'SAFE_MODE';
        reasons.push(
          `Recalled Bus-A star-tracker dropout history at Kp >= 6; commanding SAFE_MODE despite science-time cost.`
        );
      } else if (effectiveKp >= 7) {
        action = 'SAFE_MODE';
        reasons.push(`Forecast Kp ${kp} exceeds safe optical attitude margin.`);
      } else {
        action = 'MONITOR';
        reasons.push(`Effective Kp ${effectiveKp} remains below recalled Bus-A upset threshold.`);
      }
    } else if (sat.bus_family === 'BUS-B') {
      if (effectiveKp >= 8) {
        action = 'SAFE_MODE';
        reasons.push(`Severe G4 Kp ${effectiveKp} exceeds Bus-B safe margin; safing to protect S-band PA.`);
      } else if (effectiveKp >= 6.5) {
        action = 'DEFER_MANEUVERS';
        reasons.push(
          `Recalled Bus-B resilience at G3: DEFER_MANEUVERS avoids unnecessary safing science loss.`
        );
      } else {
        action = 'MONITOR';
        reasons.push(`Recalled forecast history indicates Bus-B holds nominal posture.`);
      }
    } else {
      // BUS-C
      if (sat.orbital_shell_km <= 435 && effectiveKp >= 7) {
        action = 'RAISE_ALTITUDE';
        reasons.push(
          `Recalled VLEO drag vulnerability at ${sat.orbital_shell_km} km: RAISE_ALTITUDE protects orbit margin.`
        );
      } else if (effectiveKp >= 7.5) {
        action = 'DEFER_MANEUVERS';
        reasons.push(`High-shell Bus-C (${sat.orbital_shell_km} km) avoids drag surge; deferring maneuvers only.`);
      } else {
        action = 'MONITOR';
        reasons.push(`Shell ${sat.orbital_shell_km} km requires monitoring only under effective Kp ${effectiveKp}.`);
      }
    }

    if (heliosOvercalled) {
      reasons.push(
        `Adjusted for recalled ${storm.forecast_source} historical over-call tendency.`
      );
    }

    return {
      spacecraft_id: sat.id,
      recommended_action: action,
      confidence: 0.84,
      reasons,
      memory_ids: citedIds,
    };
  });
}

function extractJsonPayload(rawContent: string): unknown {
  const trimmed = rawContent.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

export async function runGroqFleetAdvisor(params: {
  groq: GroqCallConfig;
  storm: StormEvent;
  satellites: SatelliteSpec[];
  recalledMemories: RecalledMemoryItem[];
  mode: 'memoryless' | 'storm-memory';
  fetchFn?: typeof fetch;
}): Promise<AgentRunMeta> {
  const { groq, storm, satellites, recalledMemories, mode } = params;
  const fetchImpl = params.fetchFn ?? fetch;

  if (!groq.apiKey) {
    return {
      source: 'deterministic-fallback',
      model: groq.model,
      retried: false,
      error_note: 'GROQ_API_KEY is not configured; using deterministic safe fallback.',
      recommendations: buildDeterministicFallback(storm, satellites, recalledMemories, mode),
    };
  }

  const expectedIds = satellites.map((s) => s.id);
  const memoriesForPrompt =
    mode === 'storm-memory'
      ? recalledMemories.slice(0, 12).map((m) => ({
          id: m.id,
          text: m.text.slice(0, 220),
        }))
      : [];

  const systemPrompt =
    mode === 'memoryless'
      ? [
          'You are an advisory satellite mission-operations AI evaluating a geomagnetic storm WITHOUT any fleet operational history.',
          'You ONLY have generic space-weather textbook rules: Kp >= 8 -> SAFE_MODE across fleet; Kp 7 -> DEFER_MANEUVERS across fleet; Kp <= 6 -> MONITOR.',
          'Return ONLY valid JSON matching: {"recommendations":[{"spacecraft_id":"...","recommended_action":"MONITOR|DEFER_MANEUVERS|SAFE_MODE|RAISE_ALTITUDE","confidence":0.0,"reasons":["..."],"memory_ids":[]}]}',
          'Do NOT invent memories. memory_ids MUST be empty []. Include ALL 12 spacecraft IDs.',
        ].join(' ')
      : [
          'You are STORM MEMORY, an advisory satellite mission-operations AI for Meridian Orbital.',
          'Analyze the incoming geomagnetic storm AND the recalled Hindsight operational memories provided below.',
          'If no relevant memories exist in recalled_memories, state "Insufficient history — falling back to textbook thresholds." and leave memory_ids empty.',
          'When memories ARE provided, differentiate spacecraft postures based on recalled anomalies, bus-family patterns, orbital shell drag, and forecast source accuracy.',
          'ONLY cite memory_ids that appear verbatim in recalled_memories[].id. NEVER fabricate memory IDs.',
          'Return ONLY valid JSON matching: {"recommendations":[{"spacecraft_id":"...","recommended_action":"MONITOR|DEFER_MANEUVERS|SAFE_MODE|RAISE_ALTITUDE","confidence":0.0,"reasons":["..."],"memory_ids":["..."]}]}',
          'Include ALL 12 spacecraft IDs.',
        ].join(' ');

  const userPayload = {
    storm: {
      id: storm.id,
      name: storm.name,
      forecast_level: storm.forecast_level,
      kp_forecast: storm.kp_forecast,
      time_to_impact_hours: storm.time_to_impact_hours,
      forecast_source: storm.forecast_source,
      solar_wind_kms: storm.solar_wind_kms,
      bz_nt: storm.bz_nt,
      briefing: storm.briefing,
    },
    satellites: satellites.map((s) => ({
      id: s.id,
      name: s.name,
      bus_family: s.bus_family,
      mission: s.mission,
      orbital_shell_km: s.orbital_shell_km,
      drag_margin_days: s.drag_margin_days,
      science_value_per_hour: s.science_value_per_hour,
    })),
    recalled_memories: memoriesForPrompt,
  };

  let lastError = '';
  let retried = false;

  for (let attempt = 0; attempt < 2; attempt++) {
    if (attempt === 1) retried = true;

    const messages: Array<{ role: 'system' | 'user'; content: string }> = [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content:
          attempt === 0
            ? JSON.stringify(userPayload)
            : `${JSON.stringify(userPayload)}\n\nPREVIOUS RESPONSE FAILED VALIDATION (${lastError}). Fix the JSON structure, include all 12 spacecraft IDs (${expectedIds.join(', ')}), use only valid posture actions, and cite only exact IDs from recalled_memories.`,
      },
    ];

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), groq.timeoutMs ?? 25000);

      const res = await fetchImpl('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groq.apiKey}`,
        },
        body: JSON.stringify({
          model: groq.model,
          temperature: 0.15,
          response_format: { type: 'json_object' },
          messages,
        }),
        signal: controller.signal,
      });

      clearTimeout(timer);

      const body = (await res.json()) as GroqChatCompletionResponse;
      if (!res.ok) {
        const msg = body.error?.message ?? `HTTP ${res.status}`;
        lastError = `Groq API error (${res.status}): ${msg}`;
        if (res.status === 429) {
          // Rate limit — skip retry spam and fall back safely
          break;
        }
        continue;
      }

      const content = body.choices?.[0]?.message?.content;
      if (!content) {
        lastError = 'Groq returned empty completion content';
        continue;
      }

      const rawJson = extractJsonPayload(content);
      const validated = validateAndVerifyAdvice(
        rawJson,
        expectedIds,
        mode === 'storm-memory' ? recalledMemories : []
      );

      return {
        source: 'groq-llm',
        model: groq.model,
        retried,
        recommendations: validated.recommendations,
      };
    } catch (err) {
      if (err instanceof z.ZodError) {
        lastError = err.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
      } else if (err instanceof Error) {
        lastError = err.message;
      } else {
        lastError = String(err);
      }
    }
  }

  return {
    source: 'deterministic-fallback',
    model: groq.model,
    retried,
    error_note: `Groq fallback triggered after error: ${lastError}`,
    recommendations: buildDeterministicFallback(storm, satellites, recalledMemories, mode),
  };
}
