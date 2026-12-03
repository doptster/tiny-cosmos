// Fixed-timestep simulation. tick() advances the game clock by dt ms.
import { D } from './num';
import { perkLevel, type GameState } from './state';
import { energyPerSec, starsPerSec, gainEnergy, upgradeModifiers, buyGenerator } from './economy';
import { updateComets, pruneBoosts } from './events';
import { ERAS } from '../data/eras';

export const TICK_MS = 100;

export type GameEvent = { type: 'era'; name: string; blurb: string };

export function tick(s: GameState, dt: number, rng: () => number = Math.random, offline = false): GameEvent[] {
  const events: GameEvent[] = [];
  // Boosts may end mid-step: split the step at the earliest boost end so it is never over-counted.
  let remaining = dt;
  while (remaining > 0) {
    const nextEnd = s.boosts.reduce((m, b) => (b.endsAt > s.time ? Math.min(m, b.endsAt - s.time) : m), Infinity);
    const step = Math.min(remaining, nextEnd);
    const mods = upgradeModifiers(s);
    const sec = step / 1000;
    const eps = energyPerSec(s, mods);
    if (eps > 0) gainEnergy(s, eps * sec);
    const sps = starsPerSec(s, mods);
    if (sps > 0) s.stars = s.stars.add(D(sps * sec));
    s.time += step;
    remaining -= step;
    pruneBoosts(s);
  }
  s.stats.playMs += offline ? 0 : dt;

  if (!s.stellarUnlocked && s.lifetimeEnergy.gte(ERAS[1].unlockAt)) {
    s.stellarUnlocked = true;
    events.push({ type: 'era', name: ERAS[1].name, blurb: ERAS[1].blurb });
  }
  if (perkLevel(s, 'autoQuark')) buyGenerator(s, 'quark', 'max');
  if (perkLevel(s, 'autoProton')) buyGenerator(s, 'proton', 'max');
  updateComets(s, rng, offline);
  return events;
}
