import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Database,
  Loader2,
  RotateCcw,
  Satellite,
  Server,
} from 'lucide-react';
import type { PostureAction } from '@shared/types';
import { api } from '@/api/client';
import { useMissionStore } from '@/store/missionStore';
import { soundEngine } from '@/utils/sound';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { MagneticButton } from '@/components/ui/MagneticButton';
import { PostureBadge } from '@/components/ui/StatusBadge';
import { StormTimeline } from './StormTimeline';
import { ConsoleGlobe } from './ConsoleGlobe';
import { AgentPanel } from './AgentPanel';
import { DecisionBar } from './DecisionBar';
import { MemoryConstellation } from './MemoryConstellation';
import { LearningCurveChart } from './LearningCurveChart';

interface MissionConsoleProps {
  reducedMotion: boolean;
}

export function MissionConsole({ reducedMotion }: MissionConsoleProps) {
  const {
    health,
    scenario,
    activeStormId,
    selectedSatelliteId,
    comparisonMode,
    adviceByStorm,
    outcomesByStormSat,
    memories,
    activeRecalledMemoryIds,
    learningCurve,
    loadingAdvice,
    loadingOutcome,
    replaying,
    replayProgress,
    errorBanner,
    setHealth,
    setScenario,
    setActiveStormId,
    setSelectedSatelliteId,
    setComparisonMode,
    setAdviceForStorm,
    setRevealedOutcome,
    setMemories,
    setLearningCurve,
    setLoadingAdvice,
    setLoadingOutcome,
    setReplaying,
    setErrorBanner,
    resetConsoleState,
  } = useMissionStore();

  const [initialLoaded, setInitialLoaded] = useState(false);

  const refreshState = useCallback(async () => {
    try {
      const [healthRes, scenarioRes, stateRes] = await Promise.all([
        api.getHealth(),
        api.getScenario(),
        api.getState(),
      ]);
      setHealth(healthRes);
      setScenario(scenarioRes);
      setMemories(stateRes.memories);
      setLearningCurve(stateRes.learning_curve);
      for (const outcome of stateRes.outcomes) {
        setRevealedOutcome(outcome.storm_id, outcome.spacecraft_id, outcome);
      }
      setErrorBanner(null);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Unable to reach Storm Memory backend API'
      );
    } finally {
      setInitialLoaded(true);
    }
  }, [
    setErrorBanner,
    setHealth,
    setLearningCurve,
    setMemories,
    setRevealedOutcome,
    setScenario,
  ]);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const activeStorm = useMemo(
    () => scenario?.storms.find((s) => s.id === activeStormId),
    [scenario, activeStormId]
  );

  const activeAdvice = adviceByStorm[activeStormId];
  const selectedSat = useMemo(
    () => scenario?.satellites.find((s) => s.id === selectedSatelliteId) ?? null,
    [scenario, selectedSatelliteId]
  );

  const postureBySat = useMemo(() => {
    const map: Record<string, PostureAction> = {};
    if (activeAdvice) {
      const recs =
        comparisonMode === 'memoryless'
          ? activeAdvice.memoryless.recommendations
          : activeAdvice.storm_memory.recommendations;
      for (const r of recs) {
        map[r.spacecraft_id] = r.recommended_action;
      }
    }
    return map;
  }, [activeAdvice, comparisonMode]);

  const highlightedSatIds = useMemo(() => {
    const set = new Set<string>();
    const recalledSet = new Set(activeRecalledMemoryIds);
    for (const mem of memories) {
      if (recalledSet.has(mem.id)) {
        set.add(mem.spacecraft_id);
      }
    }
    return set;
  }, [memories, activeRecalledMemoryIds]);

  const handleAdvise = async () => {
    setLoadingAdvice(true);
    setErrorBanner(null);
    try {
      const res = await api.adviseStorm(activeStormId, 'both');
      setAdviceForStorm(activeStormId, res);
      if (res.storm_memory.recalled_memories.length > 0) {
        soundEngine.playRecallChime();
      } else {
        soundEngine.playAlertPulse();
      }
      const healthRes = await api.getHealth();
      setHealth(healthRes);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Advise request failed');
    } finally {
      setLoadingAdvice(false);
    }
  };

  const handleRevealOutcome = async (
    satId: string,
    recommendedAction: PostureAction,
    operatorDecision: PostureAction,
    reasoning: string
  ) => {
    setLoadingOutcome(true);
    setErrorBanner(null);
    try {
      const outcome = await api.recordOutcome({
        storm_id: activeStormId,
        spacecraft_id: satId,
        recommended_action: recommendedAction,
        operator_decision: operatorDecision,
        operator_reasoning: reasoning,
      });
      setRevealedOutcome(activeStormId, satId, outcome);
      soundEngine.playRetainConfirm();
      const stateRes = await api.getState();
      setMemories(stateRes.memories);
      setLearningCurve(stateRes.learning_curve);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Failed to retain outcome in Hindsight');
    } finally {
      setLoadingOutcome(false);
    }
  };

  const handleRevealAllForStorm = async () => {
    if (!scenario || !activeStorm) return;
    setLoadingOutcome(true);
    setErrorBanner(null);
    try {
      const recMap = new Map(
        (activeAdvice?.storm_memory.recommendations ?? []).map((r) => [r.spacecraft_id, r])
      );
      for (const sat of scenario.satellites) {
        const rec = recMap.get(sat.id);
        const action: PostureAction = rec?.recommended_action ?? 'MONITOR';
        const outcome = await api.recordOutcome({
          storm_id: activeStorm.id,
          spacecraft_id: sat.id,
          recommended_action: action,
          operator_decision: action,
          operator_reasoning: `Batch executed advisory (${action}) for ${activeStorm.id}.`,
        });
        setRevealedOutcome(activeStorm.id, sat.id, outcome);
      }
      soundEngine.playRetainConfirm();
      const stateRes = await api.getState();
      setMemories(stateRes.memories);
      setLearningCurve(stateRes.learning_curve);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Batch retention to Hindsight failed'
      );
    } finally {
      setLoadingOutcome(false);
    }
  };

  const handleReplayFromScratch = async () => {
    setReplaying(true, 'Resetting Hindsight memory bank and replaying Storms 1–5...');
    setErrorBanner(null);
    try {
      resetConsoleState();
      const res = await api.resetAndReplay(true);
      setMemories(res.memories);
      setLearningCurve(res.learning_curve);
      for (const o of res.outcomes) {
        setRevealedOutcome(o.storm_id, o.spacecraft_id, o);
      }
      setActiveStormId('STORM-4');
      const advice4 = await api.adviseStorm('STORM-4', 'both');
      setAdviceForStorm('STORM-4', advice4);
      soundEngine.playRecallChime();
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Reset and replay failed');
    } finally {
      setReplaying(false, '');
    }
  };

  const advisedStormIds = useMemo(() => new Set(Object.keys(adviceByStorm)), [adviceByStorm]);

  const selectedRec = activeAdvice?.storm_memory.recommendations.find(
    (r) => r.spacecraft_id === selectedSat?.id
  );

  if (!initialLoaded) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#2DD4BF]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Status & Replay Header */}
      <GlassPanel glow className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-[10px] tracking-[0.22em] text-[#2DD4BF] uppercase">
              Scene 04 // Interactive Mission Console • {scenario?.label ?? 'SYNTHETIC SCENARIO — MERIDIAN ORBITAL'}
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-white">
              Meridian Orbital Fleet Operations Center
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Live Health Badges */}
            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-xs ${
                health?.hindsight.reachable
                  ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#6EE7B7]'
                  : 'border-[#F43F5E]/45 bg-[#F43F5E]/10 text-[#FDA4AF]'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              <span>
                Hindsight:{' '}
                {health?.hindsight.reachable
                  ? `Connected (${health.hindsight.bank_id})`
                  : 'Unavailable'}
              </span>
            </div>

            <div
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-xs ${
                health?.groq.configured
                  ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/10 text-[#5EEAD4]'
                  : 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#FCD34D]'
              }`}
            >
              <Server className="h-3.5 w-3.5" />
              <span>
                Groq: {health?.groq.configured ? health.groq.model : 'Fallback Mode'}
              </span>
            </div>

            <MagneticButton
              size="sm"
              variant="danger"
              onClick={handleReplayFromScratch}
              disabled={replaying}
            >
              {replaying ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Replaying Storms 1–5...
                </>
              ) : (
                <>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Replay From Scratch
                </>
              )}
            </MagneticButton>
          </div>
        </div>

        {replaying && (
          <div className="mt-3 rounded-xl border border-[#2DD4BF]/35 bg-[#2DD4BF]/10 px-4 py-2.5 font-mono text-xs text-[#5EEAD4]">
            {replayProgress}
          </div>
        )}

        {errorBanner && (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-[#F43F5E]/50 bg-[#F43F5E]/12 px-4 py-2.5 font-mono text-xs text-[#FDA4AF]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
        )}
      </GlassPanel>

      {/* Main 3-Column Mission Console Grid */}
      {scenario && (
        <>
          <div className="grid gap-5 lg:grid-cols-12">
            {/* LEFT: Storm Timeline */}
            <div className="lg:col-span-3 lg:h-[600px]">
              <StormTimeline
                storms={scenario.storms}
                activeStormId={activeStormId}
                outcomesByStormSat={outcomesByStormSat}
                advisedStormIds={advisedStormIds}
                onSelectStorm={(id) => setActiveStormId(id)}
              />
            </div>

            {/* CENTER: Interactive 3D Globe + Selected Spacecraft Card */}
            <div className="flex flex-col gap-4 lg:col-span-5 lg:h-[600px]">
              <GlassPanel glow className="relative flex-1 overflow-hidden min-h-[340px]">
                <div className="pointer-events-none absolute top-3 left-4 z-10 flex flex-wrap gap-2 font-mono text-[10px]">
                  <span className="rounded bg-[#05070D]/80 px-2 py-0.5 text-[#34D399]">● MONITOR</span>
                  <span className="rounded bg-[#05070D]/80 px-2 py-0.5 text-[#F59E0B]">● DEFER</span>
                  <span className="rounded bg-[#05070D]/80 px-2 py-0.5 text-[#F43F5E]">● SAFE MODE</span>
                  <span className="rounded bg-[#05070D]/80 px-2 py-0.5 text-[#2DD4BF]">● RAISE ALT</span>
                </div>
                <ConsoleGlobe
                  satellites={scenario.satellites}
                  activeStorm={activeStorm}
                  selectedSatelliteId={selectedSatelliteId}
                  postureBySat={postureBySat}
                  highlightedSatIds={highlightedSatIds}
                  reducedMotion={reducedMotion}
                  onSelectSatellite={(id) => setSelectedSatelliteId(id)}
                />
              </GlassPanel>

              {/* Selected Spacecraft Info Card */}
              {selectedSat && (
                <GlassPanel className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Satellite className="h-4 w-4 text-[#2DD4BF]" />
                      <span className="font-display text-base font-semibold text-white">
                        {selectedSat.id} — {selectedSat.name}
                      </span>
                    </div>
                    {selectedRec && <PostureBadge action={selectedRec.recommended_action} />}
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-300 sm:grid-cols-4">
                    <span>{selectedSat.bus_family}</span>
                    <span>{selectedSat.orbital_shell_km} km</span>
                    <span>Inc {selectedSat.inclination_deg}°</span>
                    <span>Drag {selectedSat.drag_margin_days}d</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{selectedSat.notes}</p>
                  {selectedRec && selectedRec.memory_ids.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 font-mono text-[10px]">
                      <Activity className="h-3 w-3 text-[#34D399]" />
                      <span className="text-slate-400">Cited memories:</span>
                      {selectedRec.memory_ids.map((id) => (
                        <span
                          key={id}
                          className="rounded border border-[#34D399]/35 bg-[#34D399]/10 px-1.5 py-0.5 text-[#6EE7B7]"
                        >
                          {id.slice(0, 12)}
                        </span>
                      ))}
                    </div>
                  )}
                </GlassPanel>
              )}
            </div>

            {/* RIGHT: Agent Advisory Panel */}
            <div className="lg:col-span-4 lg:h-[600px]">
              <AgentPanel
                satellites={scenario.satellites}
                selectedSatelliteId={selectedSatelliteId}
                comparisonMode={comparisonMode}
                advice={activeAdvice}
                loading={loadingAdvice}
                onChangeMode={(m) => setComparisonMode(m)}
                onAdvise={handleAdvise}
                onSelectSatellite={(id) => setSelectedSatelliteId(id)}
              />
            </div>
          </div>

          {/* BOTTOM: Operator Decision Bar & Outcome Reveal */}
          <DecisionBar
            storm={activeStorm}
            satellites={scenario.satellites}
            selectedSatelliteId={selectedSatelliteId}
            advice={activeAdvice}
            outcomesByStormSat={outcomesByStormSat}
            loadingOutcome={loadingOutcome}
            onSelectSatellite={(id) => setSelectedSatelliteId(id)}
            onRevealOutcome={handleRevealOutcome}
            onRevealAllForStorm={handleRevealAllForStorm}
          />

          {/* SIGNATURE VISUALIZATION: Memory Constellation & Learning Curve */}
          <MemoryConstellation
            memories={memories}
            recalledMemoryIds={activeRecalledMemoryIds}
            satellites={scenario.satellites}
            storms={scenario.storms}
            reducedMotion={reducedMotion}
            onSelectSatellite={(id) => setSelectedSatelliteId(id)}
          />

          <LearningCurveChart data={learningCurve} />
        </>
      )}
    </div>
  );
}
