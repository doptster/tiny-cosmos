import { describe, it, expect } from 'vitest';
import { initialState, SAVE_VERSION } from '../src/core/state';
import { serialize, deserialize, exportSave, importSave } from '../src/core/save';
import { D } from '../src/core/num';

const T0 = 1_700_000_000_000;

describe('save / load', () => {
  it('round-trips state including big numbers', () => {
    const s = initialState(T0);
    s.energy = D('1.5e500');
    s.gens.atom = 12;
    s.upgrades.tap1 = true;
    s.perks.echo = 2;
    const back = deserialize(serialize(s));
    expect(back.energy.eq(D('1.5e500'))).toBe(true);
    expect(back.gens.atom).toBe(12);
    expect(back.upgrades.tap1).toBe(true);
    expect(back.perks.echo).toBe(2);
    expect(back.time).toBe(T0);
  });
  it('export / import string works', () => {
    const s = initialState(T0);
    s.energy = D(42);
    expect(importSave(exportSave(s)).energy.toNumber()).toBe(42);
  });
  it('migrates a v0 save and fills missing fields with defaults', () => {
    const v0 = JSON.stringify({ version: 0, savedAt: T0, state: { time: T0, energy: '99', upgrades: ['tap1'], gens: { quark: 3 } } });
    const s = deserialize(v0, T0);
    expect(s.upgrades).toEqual({ tap1: true });
    expect(s.gens.quark).toBe(3);
    expect(s.gens.pulsar).toBe(0);
    expect(s.energy.toNumber()).toBe(99);
    expect(s.settings.buyAmount).toBe(1);
    expect(SAVE_VERSION).toBeGreaterThan(0);
  });
  it('rejects garbage', () => {
    expect(() => importSave('not a save')).toThrow();
  });
});
