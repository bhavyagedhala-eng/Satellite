import { describe, expect, it } from 'vitest';
import { validateAndVerifyAdvice } from '../server/agent/schema.js';
import { runGroqFleetAdvisor } from '../server/agent/groq-client.js';
import { adviseOnStorm } from '../server/agent/advisor.js';
import { LocalMockProvider } from '../server/memory/local-mock-provider.js';
import {
  computeLearningCurve,
  evaluateDecisionAgainstGroundTruth,
  loadScenarioFromDisk,
} from '../server/scenario/engine.js';

describe('Advisory Agent, Zod Validation, Retry, Fallback & Learning Curve', () => {
  const scenario = loadScenarioFromDisk();
  const satIds = scenario.satellites.map((s) => s.id);
  const storm4 = scenario.storms.find((s) => s.id === 'STORM-4')!;

  it('rejects fabricated memory IDs during citation validation', () => {
    const recalled = [{ id: 'real-mem-1', text: 'MER-A01 star tracker dropout' }];
    const raw = {
      recommendations: satIds.map((id, idx) => ({
        spacecraft_id: id,
        recommended_action: 'SAFE_MODE',
        confidence: 0.9,
        reasons: ['Recalled star-tracker vulnerability.'],
        memory_ids: idx === 0 ? ['real-mem-1', 'hallucinated-mem-999'] : ['real-mem-1'],
      })),
    };

    const result = validateAndVerifyAdvice(raw, satIds, recalled);
    expect(result.rejectedCitations).toEqual([
      { spacecraft_id: satIds[0], invalid_id: 'hallucinated-mem-999' },
    ]);
    expect(result.recommendations[0].memory_ids).toEqual(['real-mem-1']);
  });

  it('retries once on malformed JSON and succeeds on second valid Groq response', async () => {
    let calls = 0;
    const fakeFetch: typeof fetch = async () => {
      calls++;
      if (calls === 1) {
        return new Response(
          JSON.stringify({
            choices: [{ message: { content: '{bad-json' } }],
          }),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  recommendations: satIds.map((id) => ({
                    spacecraft_id: id,
                    recommended_action: 'SAFE_MODE',
                    confidence: 0.88,
                    reasons: ['Valid second-attempt output'],
                    memory_ids: [],
                  })),
                }),
              },
            },
          ],
        }),
        { status: 200 }
      );
    };

    const res = await runGroqFleetAdvisor({
      groq: { apiKey: 'test-key', model: 'openai/gpt-oss-120b' },
      storm: storm4,
      satellites: scenario.satellites,
      recalledMemories: [],
      mode: 'memoryless',
      fetchFn: fakeFetch,
    });

    expect(calls).toBe(2);
    expect(res.source).toBe('groq-llm');
    expect(res.retried).toBe(true);
    expect(res.recommendations).toHaveLength(12);
  });

  it('falls back safely when Groq fails validation twice or returns 429', async () => {
    const badFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: '{"recommendations":[]}' } }] }), {
        status: 200,
      });

    const resBad = await runGroqFleetAdvisor({
      groq: { apiKey: 'test-key', model: 'openai/gpt-oss-120b' },
      storm: storm4,
      satellites: scenario.satellites,
      recalledMemories: [],
      mode: 'memoryless',
      fetchFn: badFetch,
    });

    expect(resBad.source).toBe('deterministic-fallback');
    expect(resBad.retried).toBe(true);
    expect(resBad.recommendations).toHaveLength(12);

    const rateLimitFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ error: { message: 'Rate limit exceeded' } }), { status: 429 });

    const res429 = await runGroqFleetAdvisor({
      groq: { apiKey: 'test-key', model: 'openai/gpt-oss-120b' },
      storm: storm4,
      satellites: scenario.satellites,
      recalledMemories: [],
      mode: 'memoryless',
      fetchFn: rateLimitFetch,
    });

    expect(res429.source).toBe('deterministic-fallback');
    expect(res429.error_note).toContain('429');
  });

  it('shows insufficient history when bank is empty and differentiates Storm 4 when memories are present', async () => {
    const provider = new LocalMockProvider();
    const bankId = 'test-advisor';
    await provider.ensureBank(bankId);

    const emptyAdvice = await adviseOnStorm({
      memoryProvider: provider,
      bankId,
      groq: { apiKey: '', model: 'openai/gpt-oss-120b' },
      storm: storm4,
      satellites: scenario.satellites,
      mode: 'both',
    });

    expect(emptyAdvice.storm_memory.memory_status).toBe('insufficient-history');
    expect(emptyAdvice.storm_memory.recalled_memories).toHaveLength(0);

    // Retain Storm 1-3 bus/VLEO lessons
    await provider.retainDecisionMemory(bankId, {
      storm_id: 'STORM-3',
      storm_level: 'G3',
      spacecraft_id: 'MER-C01',
      bus_family: 'BUS-C',
      recommended_action: 'MONITOR',
      operator_decision: 'MONITOR',
      actual_outcome: 'Thermospheric density surge at 410 km caused orbital decay',
      anomaly_occurred: 'Thermospheric density surge at 410 km caused orbital decay',
      cost_units: 750,
      lost_science_hours: 20,
      fuel_impact_kg: 1.8,
      operator_reasoning: 'Forgot VLEO drag margin.',
      aligned_with_optimal: false,
      created_at: '2026-12-17T02:00:00.000Z',
      text: 'STORM-3 G3 MER-C01 BUS-C 410 km thermospheric drag vulnerability RAISE_ALTITUDE required',
    });

    const learnedAdvice = await adviseOnStorm({
      memoryProvider: provider,
      bankId,
      groq: { apiKey: '', model: 'openai/gpt-oss-120b' },
      storm: storm4,
      satellites: scenario.satellites,
      mode: 'both',
    });

    expect(learnedAdvice.storm_memory.memory_status).toBe('recalled');
    const c01Memoryless = learnedAdvice.memoryless.recommendations.find(
      (r) => r.spacecraft_id === 'MER-C01'
    )!;
    const c01WithMemory = learnedAdvice.storm_memory.recommendations.find(
      (r) => r.spacecraft_id === 'MER-C01'
    )!;

    expect(c01Memoryless.recommended_action).toBe('SAFE_MODE');
    expect(c01WithMemory.recommended_action).toBe('RAISE_ALTITUDE');
    expect(c01WithMemory.memory_ids.length).toBeGreaterThan(0);
  });

  it('computes learning curve accurately from synthetic ground-truth evaluations', () => {
    const storm1 = scenario.storms[0];
    const evalA01 = evaluateDecisionAgainstGroundTruth(scenario, {
      storm_id: storm1.id,
      spacecraft_id: 'MER-A01',
      recommended_action: 'SAFE_MODE',
      operator_decision: 'SAFE_MODE',
      operator_reasoning: 'Test safe',
    });
    expect(evalA01.aligned).toBe(true);
    expect(evalA01.anomaly_preempted).toBe(true);

    const curve = computeLearningCurve(
      scenario,
      [{ ...evalA01, retained_memory: null }],
      []
    );
    expect(curve).toHaveLength(5);
    expect(curve[0].decisions_recorded).toBe(1);
    expect(curve[0].decision_alignment_pct).toBe(100);
    expect(curve[1].decisions_recorded).toBe(0);
  });
});
