import { D, type Num, type Notation } from './num';
import { GEN_IDS, type GenId } from '../data/generators';
import type { PerkId } from '../data/constants';

export const SAVE_VERSION = 1;

export interface Boost {
  source: 'comet' | 'anomaly';
  mult: number;
  endsAt: number;
}

export interface Comet {
  spawnedAt: number;
  expiresAt: number;
  /** 0..1 vertical lane & direction, chosen at spawn so rendering is deterministic */
  lane: number;
  dir: 1 | -1;
}

export type BuyAmount = 1 | 10 | 'max';

export interface GameState {
  /** Game clock (ms since epoch) – last time the simulation was advanced */
  time: number;
  energy: Num;
  /** Energy earned in this universe (resets on Big Bang) */
  lifetimeEnergy: Num;
  /** Energy earned across all universes */
  totalEnergy: Num;
  stars: Num;
  gens: Record<GenId, number>;
  upgrades: Record<string, true>;
  stellarUnlocked: boolean;
  /** Unspent Constants */
  constants: number;
  constantsEarned: number;
  perks: Partial<Record<PerkId, number>>;
  bigBangs: number;
  boosts: Boost[];
  comet: Comet | null;
  nextCometAt: number;
  /** Local date "YYYY-MM-DD" of last claimed daily anomaly */
  lastAnomalyDay: string;
  stats: { taps: number; comets: number; playMs: number; startedAt: number; runStartedAt: number };
  settings: { notation: Notation; buyAmount: BuyAmount };
}

export function emptyGens(): Record<GenId, number> {
  return Object.fromEntries(GEN_IDS.map((id) => [id, 0])) as Record<GenId, number>;
}

export function initialState(now: number): GameState {
  return {
    time: now,
    energy: D(0),
    lifetimeEnergy: D(0),
    totalEnergy: D(0),
    stars: D(0),
    gens: emptyGens(),
    upgrades: {},
    stellarUnlocked: false,
    constants: 0,
    constantsEarned: 0,
    perks: {},
    bigBangs: 0,
    boosts: [],
    comet: null,
    nextCometAt: now + 45_000,
    lastAnomalyDay: '',
    stats: { taps: 0, comets: 0, playMs: 0, startedAt: now, runStartedAt: now },
    settings: { notation: 'short', buyAmount: 1 },
  };
}

/** Fields stored as Decimal – used by save/load to revive them. */
export const DECIMAL_KEYS = ['energy', 'lifetimeEnergy', 'totalEnergy', 'stars'] as const;

export const perkLevel = (s: GameState, id: PerkId): number => s.perks[id] ?? 0;
