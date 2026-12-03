// Production, costs and purchases. Functions take the state and either read it or mutate it in place.
import { D, Decimal, type Num } from './num';
import { perkLevel, type GameState, type BuyAmount } from './state';
import { GENERATORS, GEN_BY_ID, type GenId } from '../data/generators';
import { UPGRADES, UPGRADE_BY_ID, type UpgradeDef } from '../data/upgrades';
import { OWNERSHIP_MILESTONES, MILESTONE_MULT } from '../data/milestones';
import { BASE_CONSTANT_BONUS } from '../data/constants';

// ---------- multipliers ----------

export interface Modifiers {
  gen: Record<GenId, number>;
  global: number;
  tapMult: number;
  tapIncomePct: number;
  starMult: number;
}

export function upgradeModifiers(s: GameState): Modifiers {
  const gen = Object.fromEntries(GENERATORS.map((g) => [g.id, 1])) as Record<GenId, number>;
  const m: Modifiers = { gen, global: 1, tapMult: 1, tapIncomePct: 0, starMult: 1 };
  for (const id in s.upgrades) {
    const u = UPGRADE_BY_ID[id];
    if (!u) continue;
    const e = u.effect;
    switch (e.type) {
      case 'genMult': m.gen[e.gen] *= e.mult; break;
      case 'tapMult': m.tapMult *= e.mult; break;
      case 'tapIncomePct': m.tapIncomePct += e.pct; break;
      case 'globalMult': m.global *= e.mult; break;
      case 'starMult': m.starMult *= e.mult; break;
    }
  }
  return m;
}

export function milestoneMult(owned: number): number {
  let m = 1;
  for (const t of OWNERSHIP_MILESTONES) if (owned >= t) m *= MILESTONE_MULT;
  return m;
}

export function nextMilestone(owned: number): number | null {
  return OWNERSHIP_MILESTONES.find((t) => t > owned) ?? null;
}

/** Bonus from Stars: x(1 + 0.05*sqrt(stars)) */
export function starBonus(s: GameState): number {
  return 1 + 0.05 * Math.sqrt(s.stars.toNumber());
}

export function constantsBonus(s: GameState): number {
  const per = BASE_CONSTANT_BONUS + 0.01 * perkLevel(s, 'echo');
  return 1 + s.constants * per;
}

export function boostMult(s: GameState, now = s.time): number {
  let m = 1;
  for (const b of s.boosts) if (b.endsAt > now) m *= b.mult;
  return m;
}

/** Everything that multiplies all production, excluding temporary boosts. */
export function permanentGlobalMult(s: GameState, mods = upgradeModifiers(s)): number {
  return mods.global * starBonus(s) * constantsBonus(s) * Math.pow(1.5, perkLevel(s, 'inflation'));
}

export function genProduction(s: GameState, id: GenId, mods = upgradeModifiers(s), global = permanentGlobalMult(s, mods) * boostMult(s)): number {
  const owned = s.gens[id];
  if (owned <= 0) return 0;
  return GEN_BY_ID[id].baseProd * owned * mods.gen[id] * milestoneMult(owned) * global;
}

/** Energy per second, including active boosts. Plain number is enough for this era range; Decimal used for totals. */
export function energyPerSec(s: GameState, mods = upgradeModifiers(s)): number {
  const global = permanentGlobalMult(s, mods) * boostMult(s);
  let total = 0;
  for (const g of GENERATORS) total += genProduction(s, g.id, mods, global);
  return total;
}

export function starsPerSec(s: GameState, mods = upgradeModifiers(s)): number {
  if (!s.stellarUnlocked) return 0;
  let total = 0;
  for (const g of GENERATORS) if (g.starProd) total += g.starProd * s.gens[g.id];
  return total * mods.starMult;
}

// ---------- tapping ----------

export function tapValue(s: GameState, mods = upgradeModifiers(s)): number {
  const base = 1 * mods.tapMult * permanentGlobalMult(s, mods) * boostMult(s);
  return base + energyPerSec(s, mods) * mods.tapIncomePct;
}

export const critChance = (s: GameState): number => 0.05 * perkLevel(s, 'critTap');

export function gainEnergy(s: GameState, amount: Num | number): void {
  const a = amount instanceof Decimal ? amount : D(amount);
  s.energy = s.energy.add(a);
  s.lifetimeEnergy = s.lifetimeEnergy.add(a);
  s.totalEnergy = s.totalEnergy.add(a);
}

/** Performs a tap. rng injected for deterministic tests. */
export function tap(s: GameState, rng: () => number = Math.random): { amount: number; crit: boolean } {
  const crit = rng() < critChance(s);
  const amount = tapValue(s) * (crit ? 10 : 1);
  gainEnergy(s, amount);
  s.stats.taps++;
  return { amount, crit };
}

// ---------- generator costs ----------

/** Cost of buying n generators starting from `owned`: base*g^owned*(g^n-1)/(g-1) */
export function costFor(id: GenId, owned: number, n: number): Num {
  const g = GEN_BY_ID[id];
  const first = D(g.baseCost).mul(Decimal.pow(g.growth, owned));
  if (n === 1) return first;
  return first.mul(Decimal.pow(g.growth, n).sub(1)).div(g.growth - 1);
}

/** Max number affordable with `budget`. */
export function maxAffordable(id: GenId, owned: number, budget: Num): number {
  const g = GEN_BY_ID[id];
  const first = D(g.baseCost).mul(Decimal.pow(g.growth, owned));
  if (budget.lt(first)) return 0;
  const n = Math.floor(Math.log10(budget.div(first).mul(g.growth - 1).add(1).toNumber()) / Math.log10(g.growth));
  // guard against float rounding
  let k = Math.max(1, n);
  while (k > 1 && costFor(id, owned, k).gt(budget)) k--;
  while (costFor(id, owned, k + 1).lte(budget)) k++;
  return k;
}

export function buyCount(s: GameState, id: GenId, amount: BuyAmount): number {
  if (amount === 'max') return Math.max(1, maxAffordable(id, s.gens[id], s.energy));
  return amount;
}

export function buyGenerator(s: GameState, id: GenId, amount: BuyAmount): number {
  const n = amount === 'max' ? maxAffordable(id, s.gens[id], s.energy) : amount;
  if (n <= 0) return 0;
  const cost = costFor(id, s.gens[id], n);
  if (cost.gt(s.energy)) return 0;
  s.energy = s.energy.sub(cost);
  s.gens[id] += n;
  return n;
}

export function isGenVisible(s: GameState, id: GenId): boolean {
  const g = GEN_BY_ID[id];
  if (g.era === 'stellar' && !s.stellarUnlocked) return false;
  return s.gens[id] > 0 || s.lifetimeEnergy.gte(g.baseCost * 0.5) || id === 'quark';
}

// ---------- upgrades ----------

export function upgradeUnlocked(s: GameState, u: UpgradeDef): boolean {
  const r = u.req;
  switch (r.type) {
    case 'owned': return s.gens[r.gen] >= r.count;
    case 'lifetime': return s.lifetimeEnergy.gte(r.amount);
    case 'era': return s.stellarUnlocked;
    case 'taps': return s.stats.taps >= r.count;
  }
}

export function availableUpgrades(s: GameState): UpgradeDef[] {
  return UPGRADES.filter((u) => !s.upgrades[u.id] && upgradeUnlocked(s, u));
}

export function buyUpgrade(s: GameState, id: string): boolean {
  const u = UPGRADE_BY_ID[id];
  if (!u || s.upgrades[id] || !upgradeUnlocked(s, u) || s.energy.lt(u.cost)) return false;
  s.energy = s.energy.sub(u.cost);
  s.upgrades[id] = true;
  return true;
}
