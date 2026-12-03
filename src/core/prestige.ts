// Big Bang: reset the universe for Constants.
import { D } from './num';
import { emptyGens, perkLevel, type GameState } from './state';
import { BIG_BANG_MIN, PERK_BY_ID, type PerkId } from '../data/constants';

export function constantsFor(lifetimeEnergy: number): number {
  if (lifetimeEnergy < BIG_BANG_MIN) return 0;
  return Math.floor(3 * Math.sqrt(lifetimeEnergy / BIG_BANG_MIN));
}

export const pendingConstants = (s: GameState): number => constantsFor(s.lifetimeEnergy.toNumber());
export const canBigBang = (s: GameState): boolean => pendingConstants(s) > 0;

/** Lifetime energy needed for the next +1 Constant. */
export function nextConstantAt(s: GameState): number {
  const n = pendingConstants(s) + 1;
  return BIG_BANG_MIN * Math.pow(n / 3, 2);
}

export function bigBang(s: GameState): number {
  const gain = pendingConstants(s);
  if (gain <= 0) return 0;
  s.constants += gain;
  s.constantsEarned += gain;
  s.bigBangs++;
  s.energy = D(0);
  s.lifetimeEnergy = D(0);
  s.stars = D(0);
  s.gens = emptyGens();
  s.upgrades = {};
  s.stellarUnlocked = false;
  s.boosts = s.boosts.filter((b) => b.source === 'anomaly'); // a daily anomaly survives the reset
  s.stats.runStartedAt = s.time;
  const momentum = perkLevel(s, 'momentum');
  if (momentum > 0) s.gens.quark = 10 * momentum;
  return gain;
}

export function perkCost(id: PerkId, level: number): number {
  const p = PERK_BY_ID[id];
  return Math.round(p.baseCost * Math.pow(p.costGrowth, level));
}

export function perkState(s: GameState, id: PerkId): 'maxed' | 'locked' | 'available' {
  const p = PERK_BY_ID[id];
  const lvl = perkLevel(s, id);
  if (lvl >= p.maxLevel) return 'maxed';
  if (p.requires && perkLevel(s, p.requires) === 0) return 'locked';
  return 'available';
}

export function buyPerk(s: GameState, id: PerkId): boolean {
  if (perkState(s, id) !== 'available') return false;
  const lvl = perkLevel(s, id);
  const cost = perkCost(id, lvl);
  if (s.constants < cost) return false;
  s.constants -= cost;
  s.perks[id] = lvl + 1;
  if (id === 'momentum') s.gens.quark = Math.max(s.gens.quark, 10 * (lvl + 1));
  return true;
}
