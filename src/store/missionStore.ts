import { create } from 'zustand';
import type {
  AdviceComparisonResult,
  PostureAction,
  RetainedMemoryRecord,
  RevealedOutcomeResult,
  StormLearningPoint,
  SyntheticScenario,
  SystemHealthStatus,
} from '@shared/types';

export interface OperatorDraftDecision {
  decision: PostureAction;
  reasoning: string;
}

interface MissionState {
  health: SystemHealthStatus | null;
  scenario: SyntheticScenario | null;
  activeStormId: string;
  selectedSatelliteId: string | null;
  comparisonMode: 'side-by-side' | 'storm-memory' | 'memoryless';
  adviceByStorm: Record<string, AdviceComparisonResult>;
  draftDecisions: Record<string, OperatorDraftDecision>; // key: `${stormId}:${satId}`
  outcomesByStormSat: Record<string, RevealedOutcomeResult>; // key: `${stormId}:${satId}`
  memories: RetainedMemoryRecord[];
  activeRecalledMemoryIds: string[];
  learningCurve: StormLearningPoint[];
  soundEnabled: boolean;
  loadingAdvice: boolean;
  loadingOutcome: boolean;
  replaying: boolean;
  replayProgress: string;
  errorBanner: string | null;

  setHealth: (health: SystemHealthStatus) => void;
  setScenario: (scenario: SyntheticScenario) => void;
  setActiveStormId: (stormId: string) => void;
  setSelectedSatelliteId: (satId: string | null) => void;
  setComparisonMode: (mode: 'side-by-side' | 'storm-memory' | 'memoryless') => void;
  setAdviceForStorm: (stormId: string, advice: AdviceComparisonResult) => void;
  setDraftDecision: (stormId: string, satId: string, decision: PostureAction, reasoning: string) => void;
  setRevealedOutcome: (stormId: string, satId: string, outcome: RevealedOutcomeResult) => void;
  setMemories: (memories: RetainedMemoryRecord[]) => void;
  setActiveRecalledMemoryIds: (ids: string[]) => void;
  setLearningCurve: (curve: StormLearningPoint[]) => void;
  setSoundEnabled: (enabled: boolean) => void;
  setLoadingAdvice: (loading: boolean) => void;
  setLoadingOutcome: (loading: boolean) => void;
  setReplaying: (replaying: boolean, progress?: string) => void;
  setErrorBanner: (err: string | null) => void;
  resetConsoleState: () => void;
}

export const useMissionStore = create<MissionState>((set) => ({
  health: null,
  scenario: null,
  activeStormId: 'STORM-1',
  selectedSatelliteId: 'MER-A01',
  comparisonMode: 'side-by-side',
  adviceByStorm: {},
  draftDecisions: {},
  outcomesByStormSat: {},
  memories: [],
  activeRecalledMemoryIds: [],
  learningCurve: [],
  soundEnabled: false,
  loadingAdvice: false,
  loadingOutcome: false,
  replaying: false,
  replayProgress: '',
  errorBanner: null,

  setHealth: (health) => set({ health }),
  setScenario: (scenario) => set({ scenario }),
  setActiveStormId: (activeStormId) => set({ activeStormId }),
  setSelectedSatelliteId: (selectedSatelliteId) => set({ selectedSatelliteId }),
  setComparisonMode: (comparisonMode) => set({ comparisonMode }),
  setAdviceForStorm: (stormId, advice) =>
    set((state) => ({
      adviceByStorm: { ...state.adviceByStorm, [stormId]: advice },
      activeRecalledMemoryIds: advice.storm_memory.recalled_memories.map((m) => m.id),
    })),
  setDraftDecision: (stormId, satId, decision, reasoning) =>
    set((state) => ({
      draftDecisions: {
        ...state.draftDecisions,
        [`${stormId}:${satId}`]: { decision, reasoning },
      },
    })),
  setRevealedOutcome: (stormId, satId, outcome) =>
    set((state) => ({
      outcomesByStormSat: {
        ...state.outcomesByStormSat,
        [`${stormId}:${satId}`]: outcome,
      },
    })),
  setMemories: (memories) => set({ memories }),
  setActiveRecalledMemoryIds: (activeRecalledMemoryIds) => set({ activeRecalledMemoryIds }),
  setLearningCurve: (learningCurve) => set({ learningCurve }),
  setSoundEnabled: (soundEnabled) => set({ soundEnabled }),
  setLoadingAdvice: (loadingAdvice) => set({ loadingAdvice }),
  setLoadingOutcome: (loadingOutcome) => set({ loadingOutcome }),
  setReplaying: (replaying, replayProgress = '') => set({ replaying, replayProgress }),
  setErrorBanner: (errorBanner) => set({ errorBanner }),
  resetConsoleState: () =>
    set({
      activeStormId: 'STORM-1',
      adviceByStorm: {},
      draftDecisions: {},
      outcomesByStormSat: {},
      memories: [],
      activeRecalledMemoryIds: [],
      learningCurve: [],
      errorBanner: null,
    }),
}));
