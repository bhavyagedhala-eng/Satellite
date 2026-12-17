import { describe, expect, it } from 'vitest';
import { LocalMockProvider } from '../server/memory/local-mock-provider.js';
import { HindsightProvider } from '../server/memory/hindsight-provider.js';

describe('MemoryProvider Interface & Reset Behavior', () => {
  it('retains, recalls, lists, and resets memories cleanly via LocalMockProvider', async () => {
    const provider = new LocalMockProvider();
    const bankId = 'test-meridian';

    await provider.ensureBank(bankId);
    const retained = await provider.retainDecisionMemory(bankId, {
      storm_id: 'STORM-1',
      storm_level: 'G2',
      spacecraft_id: 'MER-A01',
      bus_family: 'BUS-A',
      recommended_action: 'MONITOR',
      operator_decision: 'MONITOR',
      actual_outcome: 'Star-tracker single-event upsets caused attitude lock dropout (14h recovery)',
      anomaly_occurred: 'Star-tracker single-event upsets caused attitude lock dropout (14h recovery)',
      cost_units: 394,
      lost_science_hours: 14,
      fuel_impact_kg: 0.05,
      operator_reasoning: 'Followed generic G2 monitor threshold.',
      aligned_with_optimal: false,
      created_at: '2026-12-17T01:00:00.000Z',
      text: 'STORM-1 G2 MER-A01 BUS-A MONITOR star-tracker dropout recovery 14h',
    });

    expect(retained.id).toBeTruthy();

    const recalled = await provider.recallForStorm(bankId, {
      queryText: 'MER-A01 BUS-A star-tracker dropout',
      tags: ['MER-A01', 'BUS-A'],
    });
    expect(recalled.length).toBe(1);
    expect(recalled[0].id).toBe(retained.id);

    await provider.resetBank(bankId);
    const afterReset = await provider.listBankMemories(bankId);
    expect(afterReset).toHaveLength(0);
  });

  it('reports unreachable honestly when Hindsight server is not running on unused port', async () => {
    const provider = new HindsightProvider({ baseUrl: 'http://127.0.0.1:59999' });
    const health = await provider.healthCheck();
    expect(health.reachable).toBe(false);
    expect(health.error).toContain('unreachable');
  });
});
