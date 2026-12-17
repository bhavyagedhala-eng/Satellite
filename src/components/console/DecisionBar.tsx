import { useEffect, useState } from 'react';
import { Check, Eye, Loader2, ShieldAlert, CheckCircle2 } from 'lucide-react';
import type {
  AdviceComparisonResult,
  PostureAction,
  RevealedOutcomeResult,
  SatelliteSpec,
  StormEvent,
} from '@shared/types';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { PostureBadge } from '@/components/ui/StatusBadge';

const POSTURES: PostureAction[] = [
  'MONITOR',
  'DEFER_MANEUVERS',
  'SAFE_MODE',
  'RAISE_ALTITUDE',
];

interface DecisionBarProps {
  storm: StormEvent | undefined;
  satellites: SatelliteSpec[];
  selectedSatelliteId: string | null;
  advice: AdviceComparisonResult | undefined;
  outcomesByStormSat: Record<string, RevealedOutcomeResult>;
  loadingOutcome: boolean;
  onSelectSatellite: (satId: string) => void;
  onRevealOutcome: (
    satId: string,
    recommendedAction: PostureAction,
    operatorDecision: PostureAction,
    reasoning: string
  ) => Promise<void>;
  onRevealAllForStorm: () => Promise<void>;
}

export function DecisionBar({
  storm,
  satellites,
  selectedSatelliteId,
  advice,
  outcomesByStormSat,
  loadingOutcome,
  onSelectSatellite,
  onRevealOutcome,
  onRevealAllForStorm,
}: DecisionBarProps) {
  const activeSat = satellites.find((s) => s.id === selectedSatelliteId) ?? satellites[0];
  const recommended =
    advice?.storm_memory.recommendations.find((r) => r.spacecraft_id === activeSat?.id)
      ?.recommended_action ?? 'MONITOR';

  const [decision, setDecision] = useState<PostureAction>(recommended);
  const [reasoning, setReasoning] = useState('');

  useEffect(() => {
    setDecision(recommended);
    setReasoning(
      advice
        ? `Accepted Storm Memory advisory (${recommended}) for ${activeSat?.id}.`
        : ''
    );
  }, [recommended, activeSat?.id, storm?.id, advice]);

  if (!storm || !activeSat) return null;

  const outcome = outcomesByStormSat[`${storm.id}:${activeSat.id}`];

  return (
    <GlassPanel glow className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs font-semibold text-[#2DD4BF] uppercase">
            Operator Decision Bar
          </span>
          <select
            aria-label="Select spacecraft for decision"
            value={activeSat.id}
            onChange={(e) => onSelectSatellite(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs text-white"
          >
            {satellites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} — {s.name} ({s.bus_family})
              </option>
            ))}
          </select>
          <span className="font-mono text-xs text-slate-400">
            Recommended: <strong className="text-white">{recommended}</strong>
          </span>
        </div>

        <MagneticButton
          size="sm"
          variant="secondary"
          onClick={onRevealAllForStorm}
          disabled={loadingOutcome}
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-[#34D399]" />
          Accept &amp; Retain All 12 Spacecraft
        </MagneticButton>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-2">
          <p className="font-mono text-[10px] tracking-wider text-slate-400 uppercase">
            1. Accept or Override Posture
          </p>
          <div className="flex flex-wrap gap-2">
            {POSTURES.map((action) => {
              const active = decision === action;
              return (
                <button
                  key={action}
                  type="button"
                  onClick={() => setDecision(action)}
                  className={`rounded-lg border px-2.5 py-1.5 font-mono text-[11px] transition cursor-pointer ${
                    active
                      ? 'border-[#2DD4BF] bg-[#2DD4BF]/20 text-white'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:text-white'
                  }`}
                >
                  {action === recommended && <Check className="mr-1 inline h-3 w-3 text-[#34D399]" />}
                  {action}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-2">
          <label
            htmlFor="operator-reasoning-input"
            className="block font-mono text-[10px] tracking-wider text-slate-400 uppercase"
          >
            2. Operator Reasoning (Retained in Hindsight)
          </label>
          <input
            id="operator-reasoning-input"
            type="text"
            value={reasoning}
            onChange={(e) => setReasoning(e.target.value)}
            placeholder="Record rationale for future storms..."
            className="w-full rounded-xl border border-slate-700/80 bg-slate-950/80 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500"
          />
        </div>

        <div className="lg:col-span-3 flex items-end justify-end">
          <MagneticButton
            size="md"
            variant="primary"
            className="w-full"
            disabled={loadingOutcome}
            onClick={() =>
              onRevealOutcome(
                activeSat.id,
                recommended,
                decision,
                reasoning || `Operator selected ${decision} for ${activeSat.id} during ${storm.id}.`
              )
            }
          >
            {loadingOutcome ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Retaining...
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" />
                Reveal Outcome
              </>
            )}
          </MagneticButton>
        </div>
      </div>

      {/* Synthetic Outcome Reveal */}
      {outcome && (
        <div
          className={`mt-4 rounded-xl border p-4 ${
            outcome.aligned
              ? 'border-[#34D399]/40 bg-[#34D399]/8'
              : 'border-[#F43F5E]/45 bg-[#F43F5E]/8'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {outcome.aligned ? (
                <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-[#F43F5E]" />
              )}
              <span className="font-display text-sm font-semibold text-white">
                {outcome.aligned
                  ? 'Outcome Aligned with Optimal Posture'
                  : 'Posture Misaligned with Ground Truth'}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs">
              <span className="text-slate-400">Optimal:</span>
              <PostureBadge action={outcome.optimal_action} />
            </div>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-200">{outcome.outcome_summary}</p>

          <div className="mt-3 flex flex-wrap gap-4 font-mono text-[11px] text-slate-300">
            <span>Cost: {outcome.cost_units} units</span>
            <span>Science Loss: {outcome.lost_science_hours}h</span>
            <span>Fuel Impact: {outcome.fuel_impact_kg} kg</span>
            {outcome.recovery_hours > 0 && (
              <span className="text-[#FDA4AF]">Recovery: {outcome.recovery_hours}h</span>
            )}
            {outcome.anomaly_occurred && (
              <span className="text-[#FDA4AF]">Anomaly: {outcome.anomaly_occurred}</span>
            )}
          </div>

          <div className="mt-2 border-t border-slate-800/80 pt-2 font-mono text-[10px]">
            {outcome.retained_memory ? (
              <span className="text-[#6EE7B7]">
                Retained in Hindsight ({outcome.retained_memory.provider_backend}) — ID:{' '}
                {outcome.retained_memory.id}
              </span>
            ) : (
              <span className="text-[#FDA4AF]">
                {outcome.retain_error ?? 'Not retained in Hindsight'}
              </span>
            )}
          </div>
        </div>
      )}
    </GlassPanel>
  );
}
