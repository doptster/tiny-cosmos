import { describe, it, expect } from 'vitest';
import { initialState } from '../src/core/state';
import { applyOffline, offlineCapMs } from '../src/core/offline';

const T0 = 1_700_000_000_000;
const H = 3_600_000;

describe('offline progress', () => {
  it('ignores short absences', () => {
    const s = initialState(T0);
    expect(applyOffline(s, T0 + 30_000)).toBeNull();
  });
  it('earns production for the time away', () => {
    const s = initialState(T0);
    s.gens.proton = 2; // 2/s
    const r = applyOffline(s, T0 + H, () => 0.5)!;
    expect(r.simulatedMs).toBe(H);
    expect(r.energyGained.toNumber()).toBeCloseTo(7200, 3);
    expect(s.time).toBe(T0 + H);
    expect(s.comet).toBeNull();
  });
  it('caps at the offline limit and perks raise it', () => {
    const s = initialState(T0);
    s.gens.proton = 1;
    expect(offlineCapMs(s)).toBe(8 * H);
    const r = applyOffline(s, T0 + 20 * H, () => 0.5)!;
    expect(r.simulatedMs).toBe(8 * H);
    expect(r.energyGained.toNumber()).toBeCloseTo(8 * 3600, 2);
    s.perks.deepSleep = 2;
    expect(offlineCapMs(s)).toBe(16 * H);
  });
});
