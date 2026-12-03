import { GENERATORS, type GenId } from './generators';

export type UpgradeEffect =
  | { type: 'genMult'; gen: GenId; mult: number }
  | { type: 'tapMult'; mult: number }
  | { type: 'tapIncomePct'; pct: number }
  | { type: 'globalMult'; mult: number }
  | { type: 'starMult'; mult: number };

export type UpgradeReq =
  | { type: 'owned'; gen: GenId; count: number }
  | { type: 'lifetime'; amount: number }
  | { type: 'era'; era: 'stellar' }
  | { type: 'taps'; count: number };

export interface UpgradeDef {
  id: string;
  name: string;
  desc: string;
  cost: number;
  req: UpgradeReq;
  effect: UpgradeEffect;
}

export const GEN_TIER_MULT = 2;
const GEN_TIERS: { owned: number; costMult: number; label: string }[] = [
  { owned: 1, costMult: 10, label: 'I' },
  { owned: 5, costMult: 50, label: 'II' },
  { owned: 25, costMult: 500, label: 'III' },
  { owned: 75, costMult: 50000, label: 'IV' },
];

const TIER_NAMES: Record<GenId, string> = {
  quark: 'Spin Flip',
  proton: 'Strong Force',
  atom: 'Orbital Shells',
  molecule: 'Covalent Bonds',
  dust: 'Accretion',
  nursery: 'Protostar Feed',
  pulsar: 'Magnetar Lock',
};

const genUpgrades: UpgradeDef[] = GENERATORS.flatMap((g) =>
  GEN_TIERS.map((t) => ({
    id: `${g.id}_${t.label}`,
    name: `${TIER_NAMES[g.id]} ${t.label}`,
    desc: `${g.name} output x${GEN_TIER_MULT}`,
    cost: g.baseCost * t.costMult,
    req: { type: 'owned', gen: g.id, count: t.owned } as UpgradeReq,
    effect: { type: 'genMult', gen: g.id, mult: GEN_TIER_MULT } as UpgradeEffect,
  })),
);

const special: UpgradeDef[] = [
  { id: 'tap1', name: 'Static Fingers', desc: 'Taps x2', cost: 100, req: { type: 'taps', count: 20 }, effect: { type: 'tapMult', mult: 2 } },
  { id: 'tap2', name: 'Charged Touch', desc: 'Taps x2', cost: 2500, req: { type: 'taps', count: 150 }, effect: { type: 'tapMult', mult: 2 } },
  { id: 'tap3', name: 'Resonant Tap', desc: 'Taps also give 1% of your income', cost: 50000, req: { type: 'taps', count: 400 }, effect: { type: 'tapIncomePct', pct: 0.01 } },
  { id: 'tap4', name: 'Quantum Touch', desc: 'Taps also give +2% of your income', cost: 5e6, req: { type: 'taps', count: 1000 }, effect: { type: 'tapIncomePct', pct: 0.02 } },
  { id: 'tap5', name: 'Singular Finger', desc: 'Taps also give +3% of your income', cost: 5e8, req: { type: 'taps', count: 2500 }, effect: { type: 'tapIncomePct', pct: 0.03 } },
  { id: 'glob1', name: 'Cosmic Harmony', desc: 'All production x1.5', cost: 1e5, req: { type: 'lifetime', amount: 5e4 }, effect: { type: 'globalMult', mult: 1.5 } },
  { id: 'glob2', name: 'Inflation Field', desc: 'All production x2', cost: 1e7, req: { type: 'lifetime', amount: 5e6 }, effect: { type: 'globalMult', mult: 2 } },
  { id: 'glob3', name: 'Dark Energy Tap', desc: 'All production x2', cost: 3e8, req: { type: 'lifetime', amount: 1.5e8 }, effect: { type: 'globalMult', mult: 2 } },
  { id: 'star1', name: 'Stellar Wind', desc: 'Star formation x2', cost: 2e6, req: { type: 'era', era: 'stellar' }, effect: { type: 'starMult', mult: 2 } },
  { id: 'star2', name: 'Supernova Seeds', desc: 'Star formation x3', cost: 1e8, req: { type: 'lifetime', amount: 5e7 }, effect: { type: 'starMult', mult: 3 } },
];

export const UPGRADES: UpgradeDef[] = [...special, ...genUpgrades].sort((a, b) => a.cost - b.cost);
export const UPGRADE_BY_ID = Object.fromEntries(UPGRADES.map((u) => [u.id, u])) as Record<string, UpgradeDef>;
