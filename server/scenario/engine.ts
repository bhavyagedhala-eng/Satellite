import fs from 'node:fs';
import path from 'node:path';
import type {
  OperatorDecisionInput,
  PostureAction,
  RetainedMemoryRecord,
  RevealedOutcomeResult,
  StormLearningPoint,
  SyntheticScenario,
} from '../../shared/types.js';
import type { MemoryProvider } from '../memory/types.js';
import { adviseOnStorm } from '../agent/advisor.js';
import { buildDeterministicFallback, type GroqCallConfig } from '../agent/groq-client.js';

export function loadScenarioFromDisk(): SyntheticScenario {
  const filePath = path.resolve(process.cwd(), 'data', 'scenario.json');
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as SyntheticScenario;
}

export function computeLearningCurve(
  scenario: SyntheticScenario,
  outcomes: RevealedOutcomeResult[],
  memories: RetainedMemoryRecord[]
): StormLearningPoint[] {
  const outcomeMap = new Map<string, RevealedOutcomeResult>();
  for (const o of outcomes) {
    outcomeMap.set(`${o.storm_id}:${o.spacecraft_id}`, o);
  }

  let cumulativeMemories = 0;

  return scenario.storms.map((storm) => {
    const stormOutcomes = scenario.satellites
      .map((sat) => outcomeMap.get(`${storm.id}:${sat.id}`))
      .filter((x): x is RevealedOutcomeResult => Boolean(x));

    const decisionsRecorded = stormOutcomes.length;
    const alignedCount = stormOutcomes.filter((o) => o.aligned).length;
    const unnecessaryAvoided = stormOutcomes.filter((o) => o.unnecessary_safing === false && storm.outcomes[o.spacecraft_id].optimal_action !== 'SAFE_MODE' && o.operator_decision !== 'SAFE_MODE').length;
    const anomaliesPreempted = stormOutcomes.filter((o) => o.anomaly_preempted).length;
    const totalCost = stormOutcomes.reduce((acc, o) => acc + o.cost_units, 0);

    // Baseline memoryless alignment computed deterministically against ground truth
    const memorylessRecs = buildDeterministicFallback(storm, scenario.satellites, [], 'memoryless');
    const memorylessAligned = memorylessRecs.filter((rec) => {
      const gt = storm.outcomes[rec.spacecraft_id];
      return gt.acceptable_actions.includes(rec.recommended_action);
    }).length;

    const stormMemCount = memories.filter((m) => m.storm_id === storm.id).length;
    const memBefore = cumulativeMemories;
    cumulativeMemories += stormMemCount;

    return {
      storm_id: storm.id,
      storm_name: `Storm ${storm.sequence}`,
      storm_level: storm.forecast_level,
      decisions_recorded: decisionsRecorded,
      memory_count_before: memBefore,
      decision_alignment_pct:
        decisionsRecorded > 0 ? Math.round((alignedCount / decisionsRecorded) * 100) : 0,
      memoryless_alignment_pct: Math.round((memorylessAligned / scenario.satellites.length) * 100),
      unnecessary_safings_avoided: decisionsRecorded > 0 ? unnecessaryAvoided : 0,
      anomalies_preempted: decisionsRecorded > 0 ? anomaliesPreempted : 0,
      total_cost_units: totalCost,
    };
  });
}

export function evaluateDecisionAgainstGroundTruth(
  scenario: SyntheticScenario,
  input: OperatorDecisionInput
): Omit<RevealedOutcomeResult, 'retained_memory' | 'retain_error'> {
  const storm = scenario.storms.find((s) => s.id === input.storm_id);
  if (!storm) {
    throw new Error(`Unknown storm ID: ${input.storm_id}`);
  }
  const sat = scenario.satellites.find((s) => s.id === input.spacecraft_id);
  if (!sat) {
    throw new Error(`Unknown spacecraft ID: ${input.spacecraft_id}`);
  }
  const gt = storm.outcomes[sat.id];
  if (!gt) {
    throw new Error(`No ground truth found for ${storm.id}:${sat.id}`);
  }

  const decision = input.operator_decision;
  const aligned = gt.acceptable_actions.includes(decision);
  const unnecessarySafing = decision === 'SAFE_MODE' && gt.optimal_action !== 'SAFE_MODE';
  const anomalyTriggered =
    Boolean(gt.anomaly_if_monitor) &&
    !gt.acceptable_actions.includes(decision) &&
    decision === 'MONITOR';
  const anomalyPreempted = Boolean(gt.anomaly_if_monitor) && gt.acceptable_actions.includes(decision);

  const lostScience = gt.science_loss_hours_by_action[decision];
  const fuelImpact = gt.fuel_impact_kg_by_action[decision];
  const costUnits = gt.cost_units_by_action[decision];
  const recoveryHours = anomalyTriggered ? gt.recovery_hours_if_unmitigated : 0;

  return {
    storm_id: storm.id,
    spacecraft_id: sat.id,
    operator_decision: decision,
    recommended_action: input.recommended_action,
    optimal_action: gt.optimal_action,
    aligned,
    unnecessary_safing: unnecessarySafing,
    anomaly_preempted: anomalyPreempted,
    anomaly_occurred: anomalyTriggered ? gt.anomaly_if_monitor : null,
    lost_science_hours: lostScience,
    fuel_impact_kg: fuelImpact,
    cost_units: costUnits,
    recovery_hours: recoveryHours,
    outcome_summary: gt.outcome_summary,
  };
}

export class ScenarioSessionManager {
  readonly scenario: SyntheticScenario;
  private outcomes = new Map<string, RevealedOutcomeResult>();

  constructor(scenario?: SyntheticScenario) {
    this.scenario = scenario ?? loadScenarioFromDisk();
  }

  getOutcomes(): RevealedOutcomeResult[] {
    return Array.from(this.outcomes.values());
  }

  clearOutcomes(): void {
    this.outcomes.clear();
  }

  /**
   * Reconstructs synthetic ground-truth evaluations from persisted Hindsight memories
   * when the API server restarts while the Hindsight bank already holds retained memories.
   */
  hydrateFromMemories(memories: RetainedMemoryRecord[]): void {
    if (this.outcomes.size > 0 || memories.length === 0) return;
    for (const mem of memories) {
      if (!mem.storm_id || !mem.spacecraft_id) continue;
      const key = `${mem.storm_id}:${mem.spacecraft_id}`;
      if (this.outcomes.has(key)) continue;
      try {
        const evalResult = evaluateDecisionAgainstGroundTruth(this.scenario, {
          storm_id: mem.storm_id,
          spacecraft_id: mem.spacecraft_id,
          recommended_action: mem.recommended_action,
          operator_decision: mem.operator_decision,
          operator_reasoning: mem.operator_reasoning,
        });
        this.outcomes.set(key, {
          ...evalResult,
          retained_memory: mem,
        });
      } catch {
        // Ignore memory items not belonging to the active synthetic storm/spacecraft IDs
      }
    }
  }

  async recordDecisionAndRetain(params: {
    memoryProvider: MemoryProvider;
    bankId: string;
    input: OperatorDecisionInput;
  }): Promise<RevealedOutcomeResult> {
    const { memoryProvider, bankId, input } = params;
    const storm = this.scenario.storms.find((s) => s.id === input.storm_id)!;
    const sat = this.scenario.satellites.find((s) => s.id === input.spacecraft_id)!;
    const evalResult = evaluateDecisionAgainstGroundTruth(this.scenario, input);

    const forecastNote = storm.forecast_overcalled
      ? `Forecast source ${storm.forecast_source} over-called (${storm.forecast_level} Kp ${storm.kp_forecast} forecast vs ${storm.actual_level} Kp ${storm.kp_actual} actual).`
      : `Forecast source ${storm.forecast_source} matched actual ${storm.actual_level} (Kp ${storm.kp_actual}).`;

    const memoryText = [
      `[${storm.id} | Forecast ${storm.forecast_level} Kp ${storm.kp_forecast} | Actual ${storm.actual_level} Kp ${storm.kp_actual}]`,
      `Spacecraft ${sat.id} (${sat.name}, ${sat.bus_family}, shell ${sat.orbital_shell_km} km).`,
      `Recommended: ${input.recommended_action}. Operator decision: ${input.operator_decision}. Optimal: ${evalResult.optimal_action}.`,
      `Outcome: ${evalResult.outcome_summary}`,
      evalResult.anomaly_occurred
        ? `Anomaly occurred: ${evalResult.anomaly_occurred}.`
        : `No unmitigated subsystem anomaly.`,
      `Cost: ${evalResult.cost_units} units (${evalResult.lost_science_hours}h science lost, ${evalResult.fuel_impact_kg} kg fuel).`,
      `Operator reasoning: ${input.operator_reasoning || 'No notes provided.'}`,
      forecastNote,
    ].join(' ');

    const createdAt = new Date().toISOString();
    let retainedMemory: RetainedMemoryRecord | null = null;
    let retainError: string | undefined;

    try {
      retainedMemory = await memoryProvider.retainDecisionMemory(bankId, {
        storm_id: storm.id,
        storm_level: storm.forecast_level,
        spacecraft_id: sat.id,
        bus_family: sat.bus_family,
        recommended_action: input.recommended_action,
        operator_decision: input.operator_decision,
        actual_outcome: evalResult.outcome_summary,
        anomaly_occurred: evalResult.anomaly_occurred,
        cost_units: evalResult.cost_units,
        lost_science_hours: evalResult.lost_science_hours,
        fuel_impact_kg: evalResult.fuel_impact_kg,
        operator_reasoning: input.operator_reasoning,
        aligned_with_optimal: evalResult.aligned,
        created_at: createdAt,
        text: memoryText,
      });
    } catch (err) {
      retainError =
        err instanceof Error
          ? `Hindsight retain failed: ${err.message}`
          : 'Hindsight retain failed';
    }

    const fullResult: RevealedOutcomeResult = {
      ...evalResult,
      retained_memory: retainedMemory,
      retain_error: retainError,
    };

    this.outcomes.set(`${storm.id}:${sat.id}`, fullResult);
    return fullResult;
  }

  /**
   * Resets the real Hindsight bank, clears local outcomes, and optionally replays Storms 1-5
   * sequentially so each storm genuinely recalls memories retained from earlier storms.
   */
  async resetAndReplay(params: {
    memoryProvider: MemoryProvider;
    bankId: string;
    groq: GroqCallConfig;
    replayAll: boolean;
  }): Promise<{ replayedStorms: number; memories: RetainedMemoryRecord[] }> {
    const { memoryProvider, bankId, groq, replayAll } = params;

    await memoryProvider.resetBank(bankId);
    this.clearOutcomes();

    if (!replayAll) {
      return { replayedStorms: 0, memories: [] };
    }

    let replayedStorms = 0;
    for (const storm of this.scenario.storms) {
      const advice = await adviseOnStorm({
        memoryProvider,
        bankId,
        groq,
        storm,
        satellites: this.scenario.satellites,
        mode: 'storm-memory',
      });

      const recMap = new Map(
        advice.storm_memory.recommendations.map((r) => [r.spacecraft_id, r])
      );

      for (const sat of this.scenario.satellites) {
        const rec = recMap.get(sat.id);
        const recommendedAction: PostureAction = rec?.recommended_action ?? 'MONITOR';

        // In Storm 1 there is no prior history, so operator follows textbook/agent advice;
        // in later storms operator also applies recalled advisories or corrects if a gap happened.
        const operatorDecision: PostureAction = recommendedAction;
        const reasoning =
          storm.sequence === 1
            ? `Storm 1 baseline execution (${recommendedAction}) without prior fleet history.`
            : `Executed Storm Memory recommendation (${recommendedAction}) informed by ${rec?.memory_ids.length ?? 0} recalled Hindsight citation(s).`;

        const outcome = await this.recordDecisionAndRetain({
          memoryProvider,
          bankId,
          input: {
            storm_id: storm.id,
            spacecraft_id: sat.id,
            recommended_action: recommendedAction,
            operator_decision: operatorDecision,
            operator_reasoning: reasoning,
          },
        });

        if (outcome.retain_error) {
          throw new Error(outcome.retain_error);
        }
      }

      replayedStorms++;
    }

    const memories = await memoryProvider.listBankMemories(bankId, 200);
    return { replayedStorms, memories };
  }
}
