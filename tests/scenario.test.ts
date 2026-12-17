import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { generateSyntheticScenario } from '../data/generate-scenario.js';

describe('Synthetic Scenario Generator', () => {
  it('generates exactly 12 satellites across 3 bus families and 5 storms deterministically', () => {
    const s1 = generateSyntheticScenario();
    const s2 = generateSyntheticScenario();

    expect(s1).toEqual(s2);
    expect(s1.operator).toBe('Meridian Orbital');
    expect(s1.satellites).toHaveLength(12);

    const busFamilies = new Set(s1.satellites.map((sat) => sat.bus_family));
    expect(busFamilies).toEqual(new Set(['BUS-A', 'BUS-B', 'BUS-C']));

    const satIds = new Set(s1.satellites.map((sat) => sat.id));
    expect(satIds.size).toBe(12);

    expect(s1.storms).toHaveLength(5);
    expect(s1.storms.map((st) => st.id)).toEqual([
      'STORM-1',
      'STORM-2',
      'STORM-3',
      'STORM-4',
      'STORM-5',
    ]);
    expect(s1.storms.map((st) => st.forecast_level)).toEqual([
      'G2',
      'G3',
      'G3',
      'G4',
      'G4/G5-class',
    ]);

    for (const storm of s1.storms) {
      expect(Object.keys(storm.outcomes)).toHaveLength(12);
      for (const sat of s1.satellites) {
        expect(storm.outcomes[sat.id]).toBeDefined();
        expect(storm.outcomes[sat.id].spacecraft_id).toBe(sat.id);
      }
    }
  });

  it('matches the committed data/scenario.json exactly', () => {
    const scenarioPath = path.resolve(process.cwd(), 'data', 'scenario.json');
    expect(fs.existsSync(scenarioPath)).toBe(true);
    const committed = JSON.parse(fs.readFileSync(scenarioPath, 'utf8'));
    expect(committed).toEqual(generateSyntheticScenario());
  });
});
