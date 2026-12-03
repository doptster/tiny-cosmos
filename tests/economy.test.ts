import { describe, it, expect } from 'vitest';
import { initialState } from '../src/core/state';
import { costFor, maxAffordable, buyGenerator, energyPerSec, tap, buyUpgrade, milestoneMult } from '../src/core/economy';
import { tick } from '../src/core/loop';
import { D, fmt } from '../src/core/num';

const T0 = 1_700_000_000_000;

describe('costs', () => {
  it('single cost grows by 1.15', () => {
    expect(costFor('quark', 0, 1).toNumber()).toBeCloseTo(15);
    expect(costFor('quark', 1, 1).toNumber()).toBeCloseTo(17.25);
  });
  it('bulk cost equals sum of single costs', () => {
    let sum = 0;
    for (let i = 0; i < 10; i++) sum += costFor('proton', 3 + i, 1).toNumber();
    expect(costFor('proton', 3, 10).toNumber()).toBeCloseTo(sum, 6);
  });
  it('maxAffordable is exact', () => {
    const budget = D(10_000);
    const n = maxAffordable('quark', 0, budget);
    expect(costFor('quark', 0, n).lte(budget)).toBe(true);
    expect(costFor('quark', 0, n + 1).gt(budget)).toBe(true);
  });
});

describe('buying and production', () => {
  it('buys a generator and produces energy over time', () => {
    const s = initialState(T0);
    s.energy = D(15);
    expect(buyGenerator(s, 'quark', 1)).toBe(1);
    expect(s.energy.toNumber()).toBeCloseTo(0);
    expect(energyPerSec(s)).toBeCloseTo(0.1);
    tick(s, 10_000, () => 0.5);
    expect(s.energy.toNumber()).toBeCloseTo(1);
  });
  it('refuses purchases it cannot afford', () => {
    const s = initialState(T0);
    expect(buyGenerator(s, 'quark', 1)).toBe(0);
    expect(buyGenerator(s, 'quark', 'max')).toBe(0);
  });
  it('upgrades double output', () => {
    const s = initialState(T0);
    s.gens.quark = 1;
    s.energy = D(1000);
    expect(buyUpgrade(s, 'quark_I')).toBe(true);
    expect(energyPerSec(s)).toBeCloseTo(0.2);
    expect(buyUpgrade(s, 'quark_I')).toBe(false);
  });
  it('milestones stack', () => {
    expect(milestoneMult(49)).toBe(1);
    expect(milestoneMult(100)).toBe(4);
  });
  it('tap gives energy and counts', () => {
    const s = initialState(T0);
    const r = tap(s, () => 0.99);
    expect(r.amount).toBe(1);
    expect(s.stats.taps).toBe(1);
    expect(s.lifetimeEnergy.toNumber()).toBe(1);
  });
  it('boosts never over-count past their end', () => {
    const s = initialState(T0);
    s.gens.proton = 1; // 1/s
    s.boosts.push({ source: 'comet', mult: 10, endsAt: T0 + 5_000 });
    tick(s, 10_000, () => 0.5);
    // 5s at x10 + 5s at x1 = 55
    expect(s.energy.toNumber()).toBeCloseTo(55, 5);
    expect(s.boosts.length).toBe(0);
  });
});

describe('formatting', () => {
  it('formats numbers', () => {
    expect(fmt(5.25)).toBe('5.3');
    expect(fmt(950)).toBe('950');
    expect(fmt(1234)).toBe('1.23K');
    expect(fmt(4.5e12)).toBe('4.5T');
    expect(fmt(D('1e400'))).toBe('1e400');
  });
});
