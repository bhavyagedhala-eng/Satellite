import { z } from 'zod';

export const PostureActionSchema = z.enum([
  'MONITOR',
  'DEFER_MANEUVERS',
  'SAFE_MODE',
  'RAISE_ALTITUDE',
]);

export type PostureAction = z.infer<typeof PostureActionSchema>;

export const BusFamilySchema = z.enum(['BUS-A', 'BUS-B', 'BUS-C']);
export type BusFamily = z.infer<typeof BusFamilySchema>;

export const StormLevelSchema = z.enum(['G2', 'G3', 'G4', 'G4/G5-class']);
export type StormLevel = z.infer<typeof StormLevelSchema>;

export const ForecastSourceSchema = z.enum([
  'SWPC-SYNOPTIC-A',
  'HELIOS-ENSEMBLE-B',
  'MAGNETO-RAPID-C',
]);
export type ForecastSource = z.infer<typeof ForecastSourceSchema>;

export interface SatelliteSpec {
  id: string;
  name: string;
  bus_family: BusFamily;
  mission: string;
  orbital_shell_km: number;
  inclination_deg: number;
  drag_margin_days: number;
  science_value_per_hour: number;
  fuel_budget_kg: number;
  orbit_phase_rad: number;
  notes: string;
}

export interface StormGroundTruthOutcome {
  spacecraft_id: string;
  optimal_action: PostureAction;
  acceptable_actions: PostureAction[];
  anomaly_if_monitor: string | null;
  anomaly_severity: 'NONE' | 'MINOR' | 'MODERATE' | 'SEVERE';
  recovery_hours_if_unmitigated: number;
  science_loss_hours_by_action: Record<PostureAction, number>;
  fuel_impact_kg_by_action: Record<PostureAction, number>;
  cost_units_by_action: Record<PostureAction, number>;
  outcome_summary: string;
}

export interface StormEvent {
  id: string;
  sequence: number;
  name: string;
  forecast_level: StormLevel;
  actual_level: StormLevel;
  kp_forecast: number;
  kp_actual: number;
  time_to_impact_hours: number;
  forecast_source: ForecastSource;
  forecast_overcalled: boolean;
  solar_wind_kms: number;
  bz_nt: number;
  briefing: string;
  outcomes: Record<string, StormGroundTruthOutcome>;
}

export interface SyntheticScenario {
  operator: 'Meridian Orbital';
  label: 'SYNTHETIC SCENARIO — MERIDIAN ORBITAL';
  generated_at: string;
  seed: number;
  bus_profiles: Record<
    BusFamily,
    {
      label: string;
      characteristics: string;
      vulnerability_rule: string;
    }
  >;
  satellites: SatelliteSpec[];
  storms: StormEvent[];
}

// Strict LLM JSON schema per spacecraft
export const SpacecraftRecommendationSchema = z.object({
  spacecraft_id: z.string().min(1),
  recommended_action: PostureActionSchema,
  confidence: z.number().min(0).max(1),
  reasons: z.array(z.string().min(3)).min(1).max(5),
  memory_ids: z.array(z.string()),
});

export type SpacecraftRecommendation = z.infer<typeof SpacecraftRecommendationSchema>;

export const FleetAdviceResponseSchema = z.object({
  recommendations: z.array(SpacecraftRecommendationSchema).min(1),
});

export type FleetAdviceResponse = z.infer<typeof FleetAdviceResponseSchema>;

export interface RecalledMemoryItem {
  id: string;
  text: string;
  type?: string;
  occurred_at?: string;
  context?: string;
  score?: number;
  metadata?: Record<string, unknown>;
}

export interface RetainedMemoryRecord {
  id: string;
  storm_id: string;
  storm_level: StormLevel;
  spacecraft_id: string;
  bus_family: BusFamily;
  recommended_action: PostureAction;
  operator_decision: PostureAction;
  actual_outcome: string;
  anomaly_occurred: string | null;
  cost_units: number;
  lost_science_hours: number;
  fuel_impact_kg: number;
  operator_reasoning: string;
  aligned_with_optimal: boolean;
  created_at: string;
  text: string;
  provider_backend: 'hindsight' | 'local-mock';
}

export interface AdviceComparisonResult {
  storm_id: string;
  mode_used: 'memoryless' | 'storm-memory' | 'both';
  memoryless: {
    source: 'groq-llm' | 'deterministic-fallback';
    model: string;
    retried: boolean;
    error_note?: string;
    recommendations: SpacecraftRecommendation[];
  };
  storm_memory: {
    source: 'groq-llm' | 'deterministic-fallback';
    model: string;
    retried: boolean;
    error_note?: string;
    memory_status: 'recalled' | 'insufficient-history' | 'hindsight-unavailable';
    memory_banner: string;
    recalled_memories: RecalledMemoryItem[];
    recommendations: SpacecraftRecommendation[];
  };
}

export interface OperatorDecisionInput {
  storm_id: string;
  spacecraft_id: string;
  recommended_action: PostureAction;
  operator_decision: PostureAction;
  operator_reasoning: string;
}

export interface RevealedOutcomeResult {
  storm_id: string;
  spacecraft_id: string;
  operator_decision: PostureAction;
  recommended_action: PostureAction;
  optimal_action: PostureAction;
  aligned: boolean;
  unnecessary_safing: boolean;
  anomaly_preempted: boolean;
  anomaly_occurred: string | null;
  lost_science_hours: number;
  fuel_impact_kg: number;
  cost_units: number;
  recovery_hours: number;
  outcome_summary: string;
  retained_memory: RetainedMemoryRecord | null;
  retain_error?: string;
}

export interface StormLearningPoint {
  storm_id: string;
  storm_name: string;
  storm_level: StormLevel;
  decisions_recorded: number;
  memory_count_before: number;
  decision_alignment_pct: number;
  memoryless_alignment_pct: number;
  unnecessary_safings_avoided: number;
  anomalies_preempted: number;
  total_cost_units: number;
}

export interface SystemHealthStatus {
  backend: 'ok';
  hindsight: {
    provider: 'HindsightProvider' | 'LocalMockProvider';
    reachable: boolean;
    base_url: string;
    bank_id: string;
    error?: string;
  };
  groq: {
    configured: boolean;
    model: string;
  };
  band: {
    configured: boolean;
  };
}
