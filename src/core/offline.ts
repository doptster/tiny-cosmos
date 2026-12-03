// Offline progress: re-uses tick() in coarse chunks, up to the offline cap.
import { perkLevel, type GameState } from './state';
import { tick, type GameEvent } from './loop';
import { BASE_OFFLINE_CAP_H } from '../data/constants';
import type { Num } from './num';

export const OFFLINE_CHUNK_MS = 10_000;
export const OFFLINE_MIN_MS = 60_000;

export const offlineCapMs = (s: GameState): number => (BASE_OFFLINE_CAP_H + 4 * perkLevel(s, 'deepSleep')) * 3_600_000;

export interface OfflineReport {
  awayMs: number;
  simulatedMs: number;
  energyGained: Num;
  starsGained: Num;
  events: GameEvent[];
}

export function applyOffline(s: GameState, now: number, rng: () => number = Math.random): OfflineReport | null {
  const away = now - s.time;
  if (away < OFFLINE_MIN_MS) return null;
  const sim = Math.min(away, offlineCapMs(s));
  const st0 = s.stars;
  const lifetime0 = s.lifetimeEnergy;
  const events: GameEvent[] = [];
  let left = sim;
  while (left > 0) {
    const step = Math.min(OFFLINE_CHUNK_MS, left);
    events.push(...tick(s, step, rng, true));
    left -= step;
  }
  // time beyond the cap passes without production
  s.time = now;
  s.comet = null;
  if (s.nextCometAt < now) s.nextCometAt = now + 20_000;
  return {
    awayMs: away,
    simulatedMs: sim,
    energyGained: s.lifetimeEnergy.sub(lifetime0),
    starsGained: s.stars.sub(st0).max(0),
    events,
  };
}
