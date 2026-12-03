// Balance simulator: a greedy "active player" bot. Prints time to each unlock and to the first Big Bang.
// Usage: npm run sim -- [tapsPerSec=2] [cometCatchRate=0.8]
import { initialState } from '../src/core/state';
import { tick } from '../src/core/loop';
import {
  energyPerSec, costFor, buyGenerator, availableUpgrades, buyUpgrade, tap, isGenVisible, tapValue,
} from '../src/core/economy';
import { catchComet, claimAnomaly } from '../src/core/events';
import { canBigBang, pendingConstants } from '../src/core/prestige';
import { fmt, fmtTime } from '../src/core/num';
import { GENERATORS } from '../src/data/generators';

const TAPS = Number(process.argv[2] ?? 2);
const CATCH = Number(process.argv[3] ?? 0.8);
const ANOMALY = process.argv.includes('--anomaly');

let seed = 12345;
const rng = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

const T0 = 1_700_000_000_000;
const s = initialState(T0);
if (ANOMALY) claimAnomaly(s);
const seen = new Set<string>();
const log = (what: string) => console.log(`${fmtTime(s.time - T0).padStart(8)}  ${what}`);

type Option = { kind: 'gen' | 'upg'; id: string; cost: number; gain: number };

function options(): Option[] {
  const base = energyPerSec(s) + tapValue(s) * TAPS;
  const out: Option[] = [];
  for (const g of GENERATORS) {
    if (!isGenVisible(s, g.id)) continue;
    const cost = costFor(g.id, s.gens[g.id], 1).toNumber();
    s.gens[g.id]++;
    const gain = energyPerSec(s) + tapValue(s) * TAPS - base;
    s.gens[g.id]--;
    out.push({ kind: 'gen', id: g.id, cost, gain });
  }
  for (const u of availableUpgrades(s)) {
    s.upgrades[u.id] = true;
    let gain = energyPerSec(s) + tapValue(s) * TAPS - base;
    delete s.upgrades[u.id];
    if (u.effect.type === 'starMult') gain = base * 0.05; // indirect value
    out.push({ kind: 'upg', id: u.id, cost: u.cost, gain: Math.max(gain, 1e-9) });
  }
  return out;
}

const MAX = 6 * 3_600_000;
while (s.time - T0 < MAX) {
  // 1 second of play
  for (let i = 0; i < 10; i++) {
    const ev = tick(s, 100, rng);
    ev.forEach((e) => log(`*** ${e.name} unlocked`));
    if (s.comet && s.time - s.comet.spawnedAt > 1500) {
      if (rng() < CATCH) {
        const r = catchComet(s, rng);
        if (r && !seen.has('comet')) { seen.add('comet'); log(`first comet: ${r.kind}`); }
      } else s.comet = null;
    }
  }
  for (let i = 0; i < TAPS; i++) tap(s, rng);

  // greedy buying: best payback including wait time
  for (let guard = 0; guard < 50; guard++) {
    const eps = energyPerSec(s) + tapValue(s) * TAPS;
    const opts = options();
    if (!opts.length) break;
    const energy = s.energy.toNumber();
    const score = (o: Option) => o.cost / o.gain + Math.max(0, o.cost - energy) / eps;
    opts.sort((a, b) => score(a) - score(b));
    const best = opts[0];
    if (best.cost > energy) break;
    if (best.kind === 'gen') {
      buyGenerator(s, best.id as any, 1);
      const key = `gen:${best.id}`;
      if (!seen.has(key)) { seen.add(key); log(`first ${best.id}`); }
    } else {
      buyUpgrade(s, best.id);
    }
  }

  for (const m of [1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10, 1e11, 1e12]) {
    const key = `life:${m}`;
    if (!seen.has(key) && s.lifetimeEnergy.gte(m)) { seen.add(key); log(`lifetime ${fmt(m)}  (eps ${fmt(energyPerSec(s))}, stars ${fmt(s.stars)})`); }
  }
  if (canBigBang(s)) {
    log(`BIG BANG available: +${pendingConstants(s)} constants`);
    break;
  }
}
console.log('\nOwned:', JSON.stringify(s.gens));
console.log('Upgrades:', Object.keys(s.upgrades).length, ' taps:', s.stats.taps, ' comets:', s.stats.comets);
