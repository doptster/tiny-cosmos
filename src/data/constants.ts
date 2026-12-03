// Perk tree bought with Constants (the Big Bang prestige currency). Perks are permanent.
export type PerkId =
  | 'momentum'
  | 'inflation'
  | 'deepSleep'
  | 'autoQuark'
  | 'autoProton'
  | 'cometLure'
  | 'cometPower'
  | 'critTap'
  | 'echo';

export interface PerkDef {
  id: PerkId;
  name: string;
  desc: (level: number) => string;
  baseCost: number;
  costGrowth: number;
  maxLevel: number;
  requires?: PerkId;
}

export const PERKS: PerkDef[] = [
  { id: 'momentum', name: 'Momentum', desc: (l) => `Start each universe with ${10 * (l + 1)} Quark Sparks`, baseCost: 1, costGrowth: 2, maxLevel: 3 },
  { id: 'inflation', name: 'Eternal Inflation', desc: () => 'All production x1.5 (stacks)', baseCost: 2, costGrowth: 2, maxLevel: 5 },
  { id: 'deepSleep', name: 'Deep Sleep', desc: () => 'Offline progress cap +4h', baseCost: 1, costGrowth: 2, maxLevel: 4 },
  { id: 'autoQuark', name: 'Spark Automaton', desc: () => 'Auto-buys Quark Sparks', baseCost: 2, costGrowth: 1, maxLevel: 1, requires: 'momentum' },
  { id: 'autoProton', name: 'Forge Automaton', desc: () => 'Auto-buys Proton Forges', baseCost: 4, costGrowth: 1, maxLevel: 1, requires: 'autoQuark' },
  { id: 'cometLure', name: 'Comet Lure', desc: () => 'Comets appear 20% more often', baseCost: 1, costGrowth: 3, maxLevel: 2 },
  { id: 'cometPower', name: 'Comet Core', desc: () => 'Comet boost +3x stronger', baseCost: 2, costGrowth: 2, maxLevel: 3, requires: 'cometLure' },
  { id: 'critTap', name: 'Lucky Quanta', desc: () => '+5% chance for x10 critical taps', baseCost: 1, costGrowth: 2, maxLevel: 3 },
  { id: 'echo', name: 'Echo of Creation', desc: () => 'Each unspent Constant gives +1% more', baseCost: 3, costGrowth: 3, maxLevel: 3 },
];

export const PERK_BY_ID = Object.fromEntries(PERKS.map((p) => [p.id, p])) as Record<PerkId, PerkDef>;

export const BIG_BANG_MIN = 1e12;
export const BASE_CONSTANT_BONUS = 0.02;
export const BASE_OFFLINE_CAP_H = 8;
