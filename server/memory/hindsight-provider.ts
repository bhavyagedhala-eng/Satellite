import { HindsightClient } from '@vectorize-io/hindsight-client';
import type {
  BusFamily,
  PostureAction,
  RecalledMemoryItem,
  RetainedMemoryRecord,
  StormLevel,
} from '../../shared/types.js';
import type {
  MemoryHealthInfo,
  MemoryProvider,
  NewDecisionMemory,
  RecallQueryInput,
} from './types.js';

export interface HindsightProviderConfig {
  baseUrl: string;
  apiKey?: string;
}

export class HindsightProvider implements MemoryProvider {
  readonly providerName = 'HindsightProvider' as const;
  private readonly client: HindsightClient;
  private readonly baseUrl: string;

  constructor(config: HindsightProviderConfig) {
    this.baseUrl = config.baseUrl;
    this.client = new HindsightClient({
      baseUrl: config.baseUrl,
      apiKey: config.apiKey || undefined,
    });
  }

  async healthCheck(): Promise<MemoryHealthInfo> {
    try {
      const version = await this.client.getVersion();
      return {
        reachable: true,
        version: version.api_version,
      };
    } catch (err) {
      return {
        reachable: false,
        error:
          err instanceof Error
            ? `Self-hosted Hindsight unreachable at ${this.baseUrl}: ${err.message}`
            : `Self-hosted Hindsight unreachable at ${this.baseUrl}`,
      };
    }
  }

  async ensureBank(bankId: string): Promise<void> {
    await this.client.createBank(bankId, {
      name: 'Meridian Orbital Fleet Operations Memory',
      reflectMission:
        'Preserve operator storm decisions, spacecraft-specific anomalies, bus-family patterns, and forecast accuracy lessons for Meridian Orbital.',
      retainMission:
        'Preserve exact storm ID, storm level, spacecraft ID, bus family, recommended action, operator decision, outcome, cost, science loss, fuel impact, and anomalies.',
      retainExtractionMode: 'chunks',
      enableObservations: false,
      enableTextSearch: true,
      enableGraphRetrieval: true,
      enableTemporalRetrieval: true,
    });
  }

  async retainDecisionMemory(
    bankId: string,
    record: NewDecisionMemory
  ): Promise<RetainedMemoryRecord> {
    await this.ensureBank(bankId);

    const metadata: Record<string, string> = {
      storm_id: record.storm_id,
      storm_level: record.storm_level,
      spacecraft_id: record.spacecraft_id,
      bus_family: record.bus_family,
      recommended_action: record.recommended_action,
      operator_decision: record.operator_decision,
      actual_outcome: record.actual_outcome,
      anomaly_occurred: record.anomaly_occurred ?? 'NONE',
      cost_units: String(record.cost_units),
      lost_science_hours: String(record.lost_science_hours),
      fuel_impact_kg: String(record.fuel_impact_kg),
      operator_reasoning: record.operator_reasoning,
      aligned_with_optimal: String(record.aligned_with_optimal),
      created_at: record.created_at,
    };

    const documentId = `${record.storm_id}_${record.spacecraft_id}`;
    const tags = [record.storm_id, record.spacecraft_id, record.bus_family];

    await this.client.retain(bankId, record.text, {
      timestamp: record.created_at,
      context: `Meridian Orbital ${record.storm_id} (${record.storm_level}) — ${record.spacecraft_id} [${record.bus_family}]`,
      documentId,
      metadata,
      tags,
      entities: [
        { text: record.spacecraft_id, type: 'SPACECRAFT' },
        { text: record.bus_family, type: 'BUS_FAMILY' },
        { text: record.storm_id, type: 'STORM' },
      ],
      updateMode: 'replace',
      async: false,
    });

    // Query back the actual Hindsight-assigned memory unit ID
    const listed = await this.client.listMemories(bankId, {
      documentId,
      limit: 10,
    });

    const latestItem = listed.items[0];
    if (!latestItem?.id) {
      throw new Error(
        `Hindsight retain succeeded for ${documentId} but returned no verifiable memory unit ID`
      );
    }

    return {
      ...record,
      id: latestItem.id,
      provider_backend: 'hindsight',
    };
  }

  async recallForStorm(bankId: string, query: RecallQueryInput): Promise<RecalledMemoryItem[]> {
    const response = await this.client.recall(bankId, query.queryText, {
      budget: 'mid',
      maxTokens: query.maxTokens ?? 2048,
      tags: query.tags && query.tags.length > 0 ? query.tags : undefined,
      tagsMatch: query.tags && query.tags.length > 0 ? 'any' : undefined,
    });

    return response.results.map((item) => ({
      id: item.id,
      text: item.text,
      type: item.type ?? undefined,
      occurred_at: item.occurred_start ?? item.mentioned_at ?? undefined,
      context: item.context ?? undefined,
      score: item.scores?.final ?? undefined,
      metadata: (item.metadata ?? undefined) as Record<string, unknown> | undefined,
    }));
  }

  async listBankMemories(bankId: string, limit = 200): Promise<RetainedMemoryRecord[]> {
    const listed = await this.client.listMemories(bankId, { limit });

    return listed.items.map((item) => {
      const meta = (item.metadata ?? {}) as Record<string, unknown>;
      const anomalyVal = String(meta.anomaly_occurred ?? 'NONE');
      return {
        id: item.id,
        storm_id: String(meta.storm_id ?? 'UNKNOWN'),
        storm_level: (meta.storm_level as StormLevel) ?? 'G2',
        spacecraft_id: String(meta.spacecraft_id ?? 'UNKNOWN'),
        bus_family: (meta.bus_family as BusFamily) ?? 'BUS-A',
        recommended_action: (meta.recommended_action as PostureAction) ?? 'MONITOR',
        operator_decision: (meta.operator_decision as PostureAction) ?? 'MONITOR',
        actual_outcome: String(meta.actual_outcome ?? item.text ?? ''),
        anomaly_occurred: anomalyVal === 'NONE' || anomalyVal === '' ? null : anomalyVal,
        cost_units: Number(meta.cost_units ?? 0),
        lost_science_hours: Number(meta.lost_science_hours ?? 0),
        fuel_impact_kg: Number(meta.fuel_impact_kg ?? 0),
        operator_reasoning: String(meta.operator_reasoning ?? ''),
        aligned_with_optimal: String(meta.aligned_with_optimal) === 'true',
        created_at: String(meta.created_at ?? item.date ?? new Date().toISOString()),
        text: item.text ?? '',
        provider_backend: 'hindsight',
      };
    });
  }

  async resetBank(bankId: string): Promise<void> {
    try {
      await this.client.deleteBank(bankId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      // If bank did not exist yet (404), recreate cleanly; surface any real failure
      if (!msg.includes('404') && !msg.toLowerCase().includes('not found')) {
        throw err;
      }
    }
    await this.ensureBank(bankId);
  }
}
