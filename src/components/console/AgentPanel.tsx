import { Brain, Cpu, AlertCircle, Sparkles, Loader2 } from 'lucide-react';
import type {
  AdviceComparisonResult,
  SatelliteSpec,
  SpacecraftRecommendation,
} from '@shared/types';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { PostureBadge } from '@/components/ui/StatusBadge';

interface AgentPanelProps {
  satellites: SatelliteSpec[];
  selectedSatelliteId: string | null;
  comparisonMode: 'side-by-side' | 'storm-memory' | 'memoryless';
  advice: AdviceComparisonResult | undefined;
  loading: boolean;
  onChangeMode: (mode: 'side-by-side' | 'storm-memory' | 'memoryless') => void;
  onAdvise: () => void;
  onSelectSatellite: (satId: string) => void;
}

function RecommendationMiniCard({
  rec,
  sat,
  selected,
  onSelect,
  showCitations,
}: {
  rec: SpacecraftRecommendation;
  sat: SatelliteSpec | undefined;
  selected: boolean;
  onSelect: () => void;
  showCitations: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-xl border p-3 text-left transition cursor-pointer ${
        selected
          ? 'border-[#2DD4BF]/60 bg-[#0C192A]/95'
          : 'border-slate-800/80 bg-slate-950/60 hover:border-slate-700'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-mono text-xs font-semibold text-white">{rec.spacecraft_id}</span>
          {sat && (
            <span className="ml-2 font-mono text-[10px] text-slate-400">
              {sat.bus_family} • {sat.orbital_shell_km} km
            </span>
          )}
        </div>
        <PostureBadge action={rec.recommended_action} />
      </div>
      <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
        <span>Confidence: {Math.round(rec.confidence * 100)}%</span>
        {showCitations && (
          <span className={rec.memory_ids.length > 0 ? 'text-[#34D399]' : 'text-slate-500'}>
            {rec.memory_ids.length} cited mem(s)
          </span>
        )}
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{rec.reasons[0]}</p>
      {showCitations && rec.memory_ids.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {rec.memory_ids.map((id) => (
            <span
              key={id}
              className="rounded border border-[#34D399]/35 bg-[#34D399]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#6EE7B7]"
            >
              mem:{id.slice(0, 12)}
            </span>
          ))}
        </div>
      )}
    </button>
  );
}

export function AgentPanel({
  satellites,
  selectedSatelliteId,
  comparisonMode,
  advice,
  loading,
  onChangeMode,
  onAdvise,
  onSelectSatellite,
}: AgentPanelProps) {
  const satMap = new Map(satellites.map((s) => [s.id, s]));

  return (
    <GlassPanel className="flex h-full flex-col p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#2DD4BF] uppercase">
            Advisory Agent
          </p>
          <h3 className="font-display text-base font-semibold text-white">
            Memoryless vs Storm Memory
          </h3>
        </div>
        <MagneticButton size="sm" variant="primary" onClick={onAdvise} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Advising...
            </>
          ) : (
            <>
              <Sparkles className="h-3.5 w-3.5" />
              Advise Fleet
            </>
          )}
        </MagneticButton>
      </div>

      {/* Mode Switcher */}
      <div
        className="mt-3 grid grid-cols-3 gap-1 rounded-xl border border-slate-800 bg-slate-950/75 p-1 font-mono text-[11px]"
        role="tablist"
        aria-label="Agent comparison mode"
      >
        {(
          [
            { id: 'side-by-side', label: 'Side-by-Side' },
            { id: 'memoryless', label: 'Memoryless' },
            { id: 'storm-memory', label: 'Storm Memory' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={comparisonMode === tab.id}
            onClick={() => onChangeMode(tab.id)}
            className={`rounded-lg px-2 py-1.5 transition cursor-pointer ${
              comparisonMode === tab.id
                ? 'bg-[#2DD4BF]/20 text-[#5EEAD4] border border-[#2DD4BF]/40'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Status & Source Transparency Banners */}
      {advice && (
        <div className="mt-3 space-y-2">
          <div
            className={`rounded-xl border px-3 py-2 font-mono text-[11px] ${
              advice.storm_memory.memory_status === 'hindsight-unavailable'
                ? 'border-[#F43F5E]/50 bg-[#F43F5E]/10 text-[#FDA4AF]'
                : advice.storm_memory.memory_status === 'recalled'
                  ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#6EE7B7]'
                  : 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#FCD34D]'
            }`}
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{advice.storm_memory.memory_banner}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Cpu className="h-3 w-3 text-[#F59E0B]" />
              Engine:{' '}
              {advice.storm_memory.source === 'groq-llm'
                ? `Groq LLM (${advice.storm_memory.model})`
                : 'Deterministic Safe Fallback'}
            </span>
            {advice.storm_memory.retried && (
              <span className="text-[#F59E0B]">JSON Validation Retried</span>
            )}
          </div>
          {advice.storm_memory.error_note && (
            <p className="font-mono text-[10px] text-[#FDA4AF]">{advice.storm_memory.error_note}</p>
          )}
        </div>
      )}

      {/* Recommendations List */}
      <div className="mt-3 flex-1 overflow-y-auto pr-1">
        {!advice ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 p-6 text-center">
            <Brain className="h-8 w-8 text-[#2DD4BF]/60" />
            <p className="mt-3 text-sm font-medium text-slate-200">Ready to evaluate storm</p>
            <p className="mt-1 text-xs text-slate-400">
              Click <strong>Advise Fleet</strong> to run both the Memoryless baseline and the
              Hindsight-backed Storm Memory agent side by side.
            </p>
          </div>
        ) : comparisonMode === 'side-by-side' ? (
          <div className="space-y-3">
            {advice.storm_memory.recommendations.map((smRec) => {
              const mlRec = advice.memoryless.recommendations.find(
                (r) => r.spacecraft_id === smRec.spacecraft_id
              );
              const differs = mlRec && mlRec.recommended_action !== smRec.recommended_action;
              const sat = satMap.get(smRec.spacecraft_id);
              const isSelected = selectedSatelliteId === smRec.spacecraft_id;

              return (
                <div
                  key={smRec.spacecraft_id}
                  onClick={() => onSelectSatellite(smRec.spacecraft_id)}
                  className={`rounded-xl border p-3 transition cursor-pointer ${
                    isSelected
                      ? 'border-[#2DD4BF]/65 bg-[#0C192A]/95'
                      : differs
                        ? 'border-[#34D399]/35 bg-slate-950/75'
                        : 'border-slate-800/80 bg-slate-950/55'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-white">
                        {smRec.spacecraft_id}
                      </span>
                      {sat && (
                        <span className="ml-2 font-mono text-[10px] text-slate-400">
                          {sat.bus_family} • {sat.orbital_shell_km} km
                        </span>
                      )}
                    </div>
                    {differs && (
                      <span className="rounded bg-[#34D399]/15 px-1.5 py-0.5 font-mono text-[10px] text-[#6EE7B7]">
                        MEMORY DIFFERS
                      </span>
                    )}
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2">
                    <div className="rounded-lg border border-slate-800 bg-slate-950/80 p-2">
                      <p className="font-mono text-[9px] text-slate-400 uppercase">Memoryless</p>
                      <div className="mt-1">
                        {mlRec && <PostureBadge action={mlRec.recommended_action} />}
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
                        {mlRec?.reasons[0]}
                      </p>
                    </div>

                    <div className="rounded-lg border border-[#2DD4BF]/25 bg-[#091523]/90 p-2">
                      <p className="font-mono text-[9px] text-[#2DD4BF] uppercase">
                        Storm Memory ({Math.round(smRec.confidence * 100)}%)
                      </p>
                      <div className="mt-1">
                        <PostureBadge action={smRec.recommended_action} />
                      </div>
                      <p className="mt-1.5 text-[11px] leading-snug text-slate-200">
                        {smRec.reasons[0]}
                      </p>
                      {smRec.memory_ids.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {smRec.memory_ids.map((id) => (
                            <span
                              key={id}
                              className="rounded border border-[#34D399]/35 bg-[#34D399]/10 px-1 py-0.5 font-mono text-[9px] text-[#6EE7B7]"
                            >
                              mem:{id.slice(0, 10)}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            {(comparisonMode === 'memoryless'
              ? advice.memoryless.recommendations
              : advice.storm_memory.recommendations
            ).map((rec) => (
              <RecommendationMiniCard
                key={rec.spacecraft_id}
                rec={rec}
                sat={satMap.get(rec.spacecraft_id)}
                selected={selectedSatelliteId === rec.spacecraft_id}
                onSelect={() => onSelectSatellite(rec.spacecraft_id)}
                showCitations={comparisonMode === 'storm-memory'}
              />
            ))}
          </div>
        )}
      </div>
    </GlassPanel>
  );
}
