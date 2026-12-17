import type {
  RecalledMemoryItem,
  RetainedMemoryRecord,
} from '../../shared/types.js';

export type NewDecisionMemory = Omit<RetainedMemoryRecord, 'id' | 'provider_backend'>;

export interface RecallQueryInput {
  queryText: string;
  tags?: string[];
  maxTokens?: number;
}

export interface MemoryHealthInfo {
  reachable: boolean;
  version?: string;
  error?: string;
}

export interface MemoryProvider {
  readonly providerName: 'HindsightProvider' | 'LocalMockProvider';
  healthCheck(): Promise<MemoryHealthInfo>;
  ensureBank(bankId: string): Promise<void>;
  retainDecisionMemory(bankId: string, record: NewDecisionMemory): Promise<RetainedMemoryRecord>;
  recallForStorm(bankId: string, query: RecallQueryInput): Promise<RecalledMemoryItem[]>;
  listBankMemories(bankId: string, limit?: number): Promise<RetainedMemoryRecord[]>;
  resetBank(bankId: string): Promise<void>;
}
