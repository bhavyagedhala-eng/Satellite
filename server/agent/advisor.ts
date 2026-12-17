import type {
  AdviceComparisonResult,
  RecalledMemoryItem,
  SatelliteSpec,
  StormEvent,
} from '../../shared/types.js';
import type { MemoryProvider } from '../memory/types.js';
import { runGroqFleetAdvisor, type GroqCallConfig } from './groq-client.js';

export interface AdviseParams {
  memoryProvider: MemoryProvider;
  bankId: string;
  groq: GroqCallConfig;
  storm: StormEvent;
  satellites: SatelliteSpec[];
  mode: 'memoryless' | 'storm-memory' | 'both';
  fetchFn?: typeof fetch;
}

/**
 * Recalls spacecraft-specific, bus-family, and forecast-accuracy memories from Hindsight,
 * deduplicates by memory ID, and evaluates Memoryless vs Storm Memory modes.
 */
export async function adviseOnStorm(params: AdviseParams): Promise<AdviceComparisonResult> {
  const { memoryProvider, bankId, groq, storm, satellites, mode, fetchFn } = params;

  // 1. Run Memoryless evaluation (if requested) — NEVER receives historical memories
  const memorylessRun =
    mode === 'memoryless' || mode === 'both'
      ? await runGroqFleetAdvisor({
          groq,
          storm,
          satellites,
          recalledMemories: [],
          mode: 'memoryless',
          fetchFn,
        })
      : {
          source: 'deterministic-fallback' as const,
          model: groq.model,
          retried: false,
          recommendations: [],
        };

  // 2. Run Storm Memory recall + evaluation
  let memoryStatus: AdviceComparisonResult['storm_memory']['memory_status'] = 'insufficient-history';
  let memoryBanner = 'Insufficient history — falling back to textbook thresholds.';
  let recalledMemories: RecalledMemoryItem[] = [];

  if (mode === 'storm-memory' || mode === 'both') {
    const health = await memoryProvider.healthCheck();
    if (!health.reachable) {
      memoryStatus = 'hindsight-unavailable';
      memoryBanner =
        health.error ??
        'Hindsight memory engine is unreachable. Genuine memory functionality is unavailable.';
    } else {
      await memoryProvider.ensureBank(bankId);

      // Recall in three focused dimensions: bus families, forecast source, and spacecraft anomalies
      const [busMemories, forecastMemories, spacecraftMemories] = await Promise.all([
        memoryProvider.recallForStorm(bankId, {
          queryText: `${storm.forecast_level} Kp ${storm.kp_forecast} BUS-A star-tracker BUS-B maneuver BUS-C altitude drag`,
          tags: ['BUS-A', 'BUS-B', 'BUS-C'],
          maxTokens: 1600,
        }),
        memoryProvider.recallForStorm(bankId, {
          queryText: `${storm.forecast_source} forecast accuracy over-call overcalled actual Kp`,
          maxTokens: 900,
        }),
        memoryProvider.recallForStorm(bankId, {
          queryText: `Meridian Orbital spacecraft anomalies recovery science loss ${satellites.map((s) => s.id).join(' ')}`,
          maxTokens: 1600,
        }),
      ]);

      const merged = new Map<string, RecalledMemoryItem>();
      for (const item of [...spacecraftMemories, ...busMemories, ...forecastMemories]) {
        if (!merged.has(item.id)) {
          merged.set(item.id, item);
        }
      }
      recalledMemories = Array.from(merged.values());

      if (recalledMemories.length > 0) {
        memoryStatus = 'recalled';
        memoryBanner = `Recalled ${recalledMemories.length} verified memory unit(s) from Hindsight bank "${bankId}".`;
      } else {
        memoryStatus = 'insufficient-history';
        memoryBanner = 'Insufficient history — falling back to textbook thresholds.';
      }
    }
  }

  const stormMemoryRun =
    mode === 'storm-memory' || mode === 'both'
      ? await runGroqFleetAdvisor({
          groq,
          storm,
          satellites,
          recalledMemories,
          mode: 'storm-memory',
          fetchFn,
        })
      : {
          source: 'deterministic-fallback' as const,
          model: groq.model,
          retried: false,
          recommendations: [],
        };

  return {
    storm_id: storm.id,
    mode_used: mode,
    memoryless: memorylessRun,
    storm_memory: {
      ...stormMemoryRun,
      memory_status: memoryStatus,
      memory_banner: memoryBanner,
      recalled_memories: recalledMemories,
    },
  };
}
