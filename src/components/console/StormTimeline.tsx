import { Wind, Zap, Clock, CheckCircle2 } from 'lucide-react';
import type { RevealedOutcomeResult, StormEvent } from '@shared/types';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { StormLevelBadge } from '@/components/ui/StatusBadge';

interface StormTimelineProps {
  storms: StormEvent[];
  activeStormId: string;
  outcomesByStormSat: Record<string, RevealedOutcomeResult>;
  advisedStormIds: Set<string>;
  onSelectStorm: (stormId: string) => void;
}

export function StormTimeline({
  storms,
  activeStormId,
  outcomesByStormSat,
  advisedStormIds,
  onSelectStorm,
}: StormTimelineProps) {
  const activeStorm = storms.find((s) => s.id === activeStormId);
  const windPct = activeStorm
    ? Math.min(Math.round(((activeStorm.solar_wind_kms - 400) / 600) * 100), 100)
    : 40;

  return (
    <GlassPanel className="flex h-full flex-col p-4">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#2DD4BF] uppercase">
            Storm Timeline
          </p>
          <h3 className="font-display text-base font-semibold text-white">
            Solar Cycle Sequence (1–5)
          </h3>
        </div>
        <Zap className="h-4 w-4 text-[#F59E0B]" />
      </div>

      {/* Animated Solar Wind Telemetry Meter */}
      {activeStorm && (
        <div className="mt-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="flex items-center justify-between font-mono text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <Wind className="h-3.5 w-3.5 text-[#F59E0B]" />
              Solar Wind: {activeStorm.solar_wind_kms} km/s
            </span>
            <span className="text-[#FDA4AF]">Bz {activeStorm.bz_nt} nT</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2DD4BF] via-[#F59E0B] to-[#F43F5E] transition-all duration-500"
              style={{ width: `${windPct}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">{activeStorm.briefing}</p>
        </div>
      )}

      <div className="mt-3 flex-1 space-y-2.5 overflow-y-auto pr-1" role="listbox" aria-label="Storm events">
        {storms.map((storm) => {
          const isActive = storm.id === activeStormId;
          const recordedCount = Object.values(outcomesByStormSat).filter(
            (o) => o.storm_id === storm.id
          ).length;
          const isAdvised = advisedStormIds.has(storm.id);

          const statusLabel =
            recordedCount === 12
              ? 'RETAINED (12/12)'
              : recordedCount > 0
                ? `IN PROGRESS (${recordedCount}/12)`
                : isAdvised
                  ? 'ADVISED'
                  : 'PENDING';

          return (
            <button
              key={storm.id}
              type="button"
              role="option"
              aria-selected={isActive}
              onClick={() => onSelectStorm(storm.id)}
              className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
                isActive
                  ? 'border-[#2DD4BF]/60 bg-[#0D1A2B]/90 shadow-[0_0_20px_rgba(45,212,191,0.12)]'
                  : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-white">{storm.id}</span>
                <StormLevelBadge level={storm.forecast_level} />
              </div>
              <p className="mt-1 text-xs font-medium text-slate-200">{storm.name}</p>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
                <span>Kp {storm.kp_forecast}</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />T-{storm.time_to_impact_hours}h
                </span>
                <span
                  className={`inline-flex items-center gap-1 ${
                    recordedCount === 12
                      ? 'text-[#34D399]'
                      : isAdvised
                        ? 'text-[#2DD4BF]'
                        : 'text-slate-400'
                  }`}
                >
                  {recordedCount === 12 && <CheckCircle2 className="h-3 w-3" />}
                  {statusLabel}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </GlassPanel>
  );
}
