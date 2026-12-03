import { describe, it, expect } from 'vitest';
import { initialState } from '../src/core/state';
import { bigBang, constantsFor, buyPerk, canBigBang } from '../src/core/prestige';
import { D } from '../src/core/num';
import { energyPerSec } from '../src/core/economy';
import { BIG_BANG_MIN as BB } from '../src/data/constants';

const T0 = 1_700_000_000_000;

describe('big bang', () => {
  it('constant formula', () => {
    expect(constantsFor(BB / 2)).toBe(0);
    expect(constantsFor(BB)).toBe(3);
    expect(constantsFor(4 * BB)).toBe(6);
  });
  it('resets the run but keeps constants and perks', () => {
    const s = initialState(T0);
    s.lifetimeEnergy = D(BB);
    s.energy = D(5e8);
    s.gens.atom = 40;
    s.upgrades.quark_I = true;
    s.stellarUnlocked = true;
    s.perks.deepSleep = 1;
    expect(canBigBang(s)).toBe(true);
    expect(bigBang(s)).toBe(3);
    expect(s.constants).toBe(3);
    expect(s.energy.toNumber()).toBe(0);
    expect(s.gens.atom).toBe(0);
    expect(s.upgrades).toEqual({});
    expect(s.stellarUnlocked).toBe(false);
    expect(s.perks.deepSleep).toBe(1);
    expect(s.bigBangs).toBe(1);
    expect(canBigBang(s)).toBe(false);
  });
  it('unspent constants boost production', () => {
    const s = initialState(T0);
    s.gens.proton = 1;
    s.constants = 10;
    expect(energyPerSec(s)).toBeCloseTo(1.2);
  });
  it('perks cost constants and respect requirements', () => {
    const s = initialState(T0);
    s.constants = 3;
    expect(buyPerk(s, 'autoQuark')).toBe(false); // requires momentum
    expect(buyPerk(s, 'momentum')).toBe(true);
    expect(s.gens.quark).toBe(10);
    expect(buyPerk(s, 'autoQuark')).toBe(true);
    expect(s.constants).toBe(0);
  });
});
