import type { RecalledMemoryItem, RetainedMemoryRecord } from '../../shared/types.js';
import type {
  MemoryHealthInfo,
  MemoryProvider,
  NewDecisionMemory,
  RecallQueryInput,
} from './types.js';

/**
 * Explicit offline/unit-test MemoryProvider implementation.
 * Never used silently in place of HindsightProvider.
 */
export class LocalMockProvider implements MemoryProvider {
  readonly providerName = 'LocalMockProvider' as const;
  private banks = new Map<string, RetainedMemoryRecord[]>();
  private seq = 1;

  async healthCheck(): Promise<MemoryHealthInfo> {
    return { reachable: true, version: 'local-mock-test' };
  }

  async ensureBank(bankId: string): Promise<void> {
    if (!this.banks.has(bankId)) {
      this.banks.set(bankId, []);
    }
  }

  async retainDecisionMemory(
    bankId: string,
    record: NewDecisionMemory
  ): Promise<RetainedMemoryRecord> {
    await this.ensureBank(bankId);
    const list = this.banks.get(bankId)!;
    const id = `mock-mem-${this.seq++}`;
    const full: RetainedMemoryRecord = {
      ...record,
      id,
      provider_backend: 'local-mock',
    };
    const existingIdx = list.findIndex(
      (m) => m.storm_id === record.storm_id && m.spacecraft_id === record.spacecraft_id
    );
    if (existingIdx >= 0) {
      list[existingIdx] = full;
    } else {
      list.push(full);
    }
    return full;
  }

  async recallForStorm(bankId: string, query: RecallQueryInput): Promise<RecalledMemoryItem[]> {
    const list = this.banks.get(bankId) ?? [];
    const tokens = query.queryText
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length > 2);

    const scored = list
      .filter((item) => {
        if (!query.tags || query.tags.length === 0) return true;
        return (
          query.tags.includes(item.spacecraft_id) ||
          query.tags.includes(item.bus_family) ||
          query.tags.includes(item.storm_id)
        );
      })
      .map((item) => {
        const hay = item.text.toLowerCase();
        const hits = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
        return { item, score: hits / Math.max(tokens.length, 1) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);

    return scored.map(({ item, score }) => ({
      id: item.id,
      text: item.text,
      type: 'experience',
      occurred_at: item.created_at,
      score,
      metadata: {
        storm_id: item.storm_id,
        spacecraft_id: item.spacecraft_id,
        bus_family: item.bus_family,
      },
    }));
  }

  async listBankMemories(bankId: string, limit = 200): Promise<RetainedMemoryRecord[]> {
    return (this.banks.get(bankId) ?? []).slice(0, limit);
  }

  async resetBank(bankId: string): Promise<void> {
    this.banks.set(bankId, []);
  }
}
