// Active-play rewards: comets and the daily anomaly.
import { perkLevel, type GameState, type Boost } from './state';
import { energyPerSec, gainEnergy } from './economy';

export const COMET_DURATION = 9_000; // ms on screen
export const COMET_BOOST_MS = 30_000;
export const ANOMALY_BOOST_MS = 15 * 60_000;
export const ANOMALY_MULT = 3;

export function cometInterval(s: GameState, rng: () => number): number {
  const base = 60_000 + rng() * 120_000; // 1–3 min
  return base * Math.pow(0.8, perkLevel(s, 'cometLure'));
}

export const cometMult = (s: GameState): number => 7 + 3 * perkLevel(s, 'cometPower');

/** Spawns / expires comets. Call every tick. When `offline`, comets are skipped entirely. */
export function updateComets(s: GameState, rng: () => number, offline = false): void {
  if (s.comet && s.time >= s.comet.expiresAt) {
    s.comet = null;
    s.nextCometAt = s.time + cometInterval(s, rng);
  }
  if (!s.comet && s.time >= s.nextCometAt) {
    if (offline) {
      s.nextCometAt = s.time + cometInterval(s, rng);
      return;
    }
    s.comet = { spawnedAt: s.time, expiresAt: s.time + COMET_DURATION, lane: 0.15 + rng() * 0.6, dir: rng() < 0.5 ? 1 : -1 };
  }
}

export type CometReward = { kind: 'boost'; mult: number; ms: number } | { kind: 'lump'; amount: number };

export function catchComet(s: GameState, rng: () => number = Math.random): CometReward | null {
  if (!s.comet) return null;
  s.comet = null;
  s.nextCometAt = s.time + cometInterval(s, rng);
  s.stats.comets++;
  if (rng() < 0.6) {
    const mult = cometMult(s);
    addBoost(s, { source: 'comet', mult, endsAt: s.time + COMET_BOOST_MS });
    return { kind: 'boost', mult, ms: COMET_BOOST_MS };
  }
  // Lump: 5 minutes of production (at least 30 energy).
  const eps = energyPerSec(s);
  const amount = Math.max(30, eps * 300);
  gainEnergy(s, amount);
  return { kind: 'lump', amount };
}

/** Same-source boosts don't stack: the new one replaces/extends the old. */
export function addBoost(s: GameState, b: Boost): void {
  const existing = s.boosts.find((x) => x.source === b.source && x.endsAt > s.time);
  if (existing) {
    existing.endsAt = Math.max(existing.endsAt, b.endsAt);
    existing.mult = Math.max(existing.mult, b.mult);
  } else {
    s.boosts.push(b);
  }
}

export function pruneBoosts(s: GameState): void {
  if (s.boosts.some((b) => b.endsAt <= s.time)) s.boosts = s.boosts.filter((b) => b.endsAt > s.time);
}

export function localDay(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const anomalyAvailable = (s: GameState, now = s.time): boolean => s.lastAnomalyDay !== localDay(now);

export function claimAnomaly(s: GameState, now = s.time): boolean {
  if (!anomalyAvailable(s, now)) return false;
  s.lastAnomalyDay = localDay(now);
  addBoost(s, { source: 'anomaly', mult: ANOMALY_MULT, endsAt: now + ANOMALY_BOOST_MS });
  return true;
}
