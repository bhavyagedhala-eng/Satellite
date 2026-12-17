import type {
  AdviceComparisonResult,
  OperatorDecisionInput,
  RetainedMemoryRecord,
  RevealedOutcomeResult,
  StormLearningPoint,
  SyntheticScenario,
  SystemHealthStatus,
} from '@shared/types';

export class ApiClientError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.details = details;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const text = await res.text();
  let parsed: unknown = null;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = { error: text };
  }

  if (!res.ok) {
    const errMsg =
      typeof parsed === 'object' && parsed !== null && 'error' in parsed
        ? String((parsed as { error: unknown }).error)
        : `HTTP ${res.status} error`;
    throw new ApiClientError(errMsg, res.status, parsed);
  }

  return parsed as T;
}

export const api = {
  getHealth: () => requestJson<SystemHealthStatus>('/api/health'),
  getScenario: () => requestJson<SyntheticScenario>('/api/scenario'),
  getState: () =>
    requestJson<{
      memories: RetainedMemoryRecord[];
      learning_curve: StormLearningPoint[];
      outcomes: RevealedOutcomeResult[];
    }>('/api/state'),
  adviseStorm: (stormId: string, mode: 'memoryless' | 'storm-memory' | 'both' = 'both') =>
    requestJson<AdviceComparisonResult>('/api/advise', {
      method: 'POST',
      body: JSON.stringify({ storm_id: stormId, mode }),
    }),
  recordOutcome: (input: OperatorDecisionInput) =>
    requestJson<RevealedOutcomeResult>('/api/outcome', {
      method: 'POST',
      body: JSON.stringify(input),
    }),
  resetAndReplay: (replayAll = true) =>
    requestJson<{
      reset: boolean;
      replayed_storms: number;
      memories: RetainedMemoryRecord[];
      learning_curve: StormLearningPoint[];
      outcomes: RevealedOutcomeResult[];
    }>('/api/reset', {
      method: 'POST',
      body: JSON.stringify({ replay_all: replayAll }),
    }),
};
